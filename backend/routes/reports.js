import { Router } from 'express';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Feedback from '../models/Feedback.js';
import User from '../models/User.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(protect);

const tzOf = (q) => {
  try { new Intl.DateTimeFormat('en', { timeZone: q }); return q; } catch { return 'UTC'; }
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/summary', requireRole('admin', 'staff'), async (req, res) => {
  const days = Math.min(365, Math.max(1, parseInt(req.query.days, 10) || 30));
  const tz = tzOf(req.query.tz || 'UTC');
  const cid = req.user.collegeId;
  const base = { collegeId: cid, createdAt: { $gte: new Date(Date.now() - days * 86400000) } };
  const valid = { ...base, status: { $ne: 'cancelled' } };

  const [totals, byDay, byHour, topItems, veg, byStatus, failedPayments, fb, users, active] = await Promise.all([
    Order.aggregate([{ $match: valid }, { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$total' } } }]),
    Order.aggregate([
      { $match: valid },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: tz } }, orders: { $sum: 1 }, revenue: { $sum: '$total' } } },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: valid },
      { $group: { _id: { $hour: { date: '$createdAt', timezone: tz } }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: valid }, { $unwind: '$items' },
      { $group: { _id: '$items.name', qty: { $sum: '$items.qty' }, revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } } } },
      { $sort: { qty: -1 } }, { $limit: 8 },
    ]),
    Order.aggregate([{ $match: valid }, { $unwind: '$items' }, { $group: { _id: '$items.isVeg', qty: { $sum: '$items.qty' } } }]),
    Order.aggregate([{ $match: base }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Payment.countDocuments({ ...base, status: 'failed' }),
    Feedback.aggregate([
      { $match: base },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 },
          positive: { $sum: { $cond: [{ $gte: ['$rating', 4] }, 1, 0] } },
          negative: { $sum: { $cond: [{ $lte: ['$rating', 2] }, 1, 0] } } } },
    ]),
    User.aggregate([{ $match: { collegeId: cid } }, { $group: { _id: '$role', count: { $sum: 1 } } }]),
    Order.distinct('userId', valid),
  ]);

  const t = totals[0] || { orders: 0, revenue: 0 };
  const f = fb[0] || { avg: 0, count: 0, positive: 0, negative: 0 };
  const userCounts = Object.fromEntries(users.map((u) => [u._id, u.count]));
  res.json({
    days,
    totals: {
      orders: t.orders, revenue: t.revenue, avgOrderValue: t.orders ? t.revenue / t.orders : 0,
      failedPayments, activeCustomers: active.length,
      students: userCounts.student || 0, faculty: userCounts.faculty || 0,
    },
    byDay: byDay.map((d) => ({ date: d._id, orders: d.orders, revenue: d.revenue })),
    byHour: byHour.map((h) => ({ hour: h._id, orders: h.orders })),
    topItems: topItems.map((i) => ({ name: i._id, qty: i.qty, revenue: i.revenue })),
    veg: veg.map((v) => ({ name: v._id ? 'Veg' : 'Non-veg', value: v.qty })),
    byStatus: byStatus.map((s) => ({ name: s._id, value: s.count })),
    feedback: { avg: f.avg || 0, count: f.count, positive: f.positive, negative: f.negative },
  });
});

// Transactions table with search / sort / filter / pagination
router.get('/orders', requireRole('admin'), async (req, res) => {
  const { search = '', status = '', sort = 'createdAt', dir = 'desc' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = 15;
  const filter = { collegeId: req.user.collegeId };
  if (['pending', 'preparing', 'ready', 'collected', 'cancelled'].includes(status)) filter.status = status;
  const q = String(search).trim().slice(0, 60);
  if (q) {
    const rx = new RegExp(esc(q), 'i');
    filter.$or = [{ customerName: rx }, { 'items.name': rx }];
    if (/^\d+$/.test(q)) filter.$or.push({ orderNumber: Number(q) });
  }
  const sortField = ['createdAt', 'total', 'orderNumber', 'status', 'customerName'].includes(sort) ? sort : 'createdAt';
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ [sortField]: dir === 'asc' ? 1 : -1 }).skip((page - 1) * limit).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ orders, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

export default router;
