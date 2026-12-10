import { Router } from 'express';
import crypto from 'crypto';
import College from '../models/College.js';
import MenuItem from '../models/MenuItem.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import { protect, requireRole } from '../middleware/auth.js';
import { emitToCollege, emitToStaff, emitToUser } from '../utils/socket.js';

const router = Router();
router.use(protect);

const METHODS = ['upi', 'card', 'wallet', 'qr'];
const ACTIVE = ['pending', 'preparing', 'ready'];
// from-status -> statuses it may move to
const ALLOWED = {
  pending: ['preparing', 'ready', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['collected', 'cancelled'],
};

// Mock payment gateway: always succeeds unless the demo failure toggle is set
async function mockGateway({ simulateFailure }) {
  await new Promise((r) => setTimeout(r, 900));
  if (simulateFailure) return { ok: false, reason: 'Payment declined (simulated failure)' };
  return { ok: true, txnRef: 'TXN' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(2).toString('hex').toUpperCase() };
}

const release = async (reserved) => {
  for (const [id, qty] of reserved) await MenuItem.updateOne({ _id: id }, { $inc: { stock: qty } });
};

router.post('/checkout', requireRole('student', 'faculty'), async (req, res) => {
  const { items, mode = 'dine-in', paymentMethod, simulateFailure = false } = req.body;
  const cid = req.user.collegeId;

  if (!Array.isArray(items) || !items.length || items.length > 30) return res.status(400).json({ message: 'Your cart is empty' });
  if (!['dine-in', 'parcel'].includes(mode)) return res.status(400).json({ message: 'Choose dine-in or parcel' });
  if (!METHODS.includes(paymentMethod)) return res.status(400).json({ message: 'Choose a payment method' });

  const menu = await MenuItem.find({ collegeId: cid, _id: { $in: items.map((i) => i.menuItemId) } });
  const byId = new Map(menu.map((m) => [String(m._id), m]));

  // Validate every line against the server-side menu; prices are never taken from the client
  const lines = [];
  const need = {};
  let total = 0;
  for (const line of items) {
    const m = byId.get(String(line.menuItemId));
    const qty = parseInt(line.qty, 10);
    if (!m) return res.status(400).json({ message: 'An item in your cart no longer exists' });
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) return res.status(400).json({ message: `Invalid quantity for ${m.name}` });
    if (!m.isAvailable) return res.status(409).json({ message: `${m.name} is not available right now` });
    const wanted = Array.isArray(line.addOns) ? line.addOns.map((a) => a.name) : [];
    const addOns = [];
    for (const n of new Set(wanted)) {
      const found = m.addOns.find((a) => a.name === n);
      if (!found) return res.status(400).json({ message: `Add-on "${n}" is not available for ${m.name}` });
      addOns.push({ name: found.name, price: found.price });
    }
    const unit = m.price + addOns.reduce((s, a) => s + a.price, 0);
    total += unit * qty;
    need[m._id] = (need[m._id] || 0) + qty;
    lines.push({ menuItemId: m._id, name: m.name, price: m.price, qty, isVeg: m.isVeg, addOns });
  }

  // Reserve stock atomically so two students cannot buy the last item
  const reserved = [];
  const touched = [];
  for (const [id, qty] of Object.entries(need)) {
    const r = await MenuItem.findOneAndUpdate(
      { _id: id, collegeId: cid, isAvailable: true, stock: { $gte: qty } },
      { $inc: { stock: -qty } },
      { new: true }
    );
    if (!r) {
      await release(reserved);
      return res.status(409).json({ message: `${byId.get(id).name} is no longer available in that quantity` });
    }
    reserved.push([id, qty]);
    touched.push(r);
  }

  const gw = await mockGateway({ simulateFailure });
  if (!gw.ok) {
    await release(reserved);
    await Payment.create({ collegeId: cid, userId: req.user._id, amount: total, method: paymentMethod, status: 'failed', flagged: true, reason: gw.reason });
    return res.status(402).json({ message: gw.reason });
  }

  const college = await College.findByIdAndUpdate(cid, { $inc: { orderCounter: 1 } }, { new: true });
  const queue = await Order.aggregate([
    { $match: { collegeId: cid, status: { $in: ['pending', 'preparing'] } } },
    { $unwind: '$items' },
    { $group: { _id: null, qty: { $sum: '$items.qty' } } },
  ]);
  const queueQty = queue[0]?.qty || 0;
  const thisQty = lines.reduce((s, l) => s + l.qty, 0);
  const minutes = Math.min(60, Math.max(1, Math.ceil(college.baseMinutes + (queueQty + thisQty) * college.perItemMinutes)));

  const payment = await Payment.create({ collegeId: cid, userId: req.user._id, amount: total, method: paymentMethod, status: 'success', txnRef: gw.txnRef });
  const order = await Order.create({
    collegeId: cid, userId: req.user._id, customerName: req.user.name, customerRole: req.user.role,
    orderNumber: college.orderCounter, items: lines, total, mode, paymentMethod, paymentId: payment._id,
    estimatedMinutes: minutes, estimatedReadyAt: new Date(Date.now() + minutes * 60000),
  });
  payment.orderId = order._id;
  await payment.save();

  touched.forEach((m) => emitToCollege(cid, 'menu:item', m));
  emitToStaff(cid, 'order:new', order);
  res.status(201).json(order);
});

router.get('/mine', requireRole('student', 'faculty'), async (req, res) => {
  res.json(await Order.find({ userId: req.user._id }).sort('-createdAt').limit(100));
});

// Staff queue. scope=active (default) or done (collected/cancelled in the last 24h)
router.get('/staff', requireRole('staff', 'admin'), async (req, res) => {
  const cid = req.user.collegeId;
  if (req.query.scope === 'done') {
    const since = new Date(Date.now() - 24 * 3600 * 1000);
    return res.json(await Order.find({ collegeId: cid, status: { $in: ['collected', 'cancelled'] }, updatedAt: { $gte: since } }).sort('-updatedAt').limit(100));
  }
  res.json(await Order.find({ collegeId: cid, status: { $in: ACTIVE } }).sort('createdAt'));
});

router.get('/:id', async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, collegeId: req.user.collegeId });
  if (!order) return res.status(404).json({ message: 'Order not found' });
  const isStaff = ['staff', 'admin'].includes(req.user.role);
  if (!isStaff && String(order.userId) !== String(req.user._id)) return res.status(403).json({ message: 'Not your order' });
  res.json(order);
});

// Human-in-the-loop: only staff move an order forward
router.patch('/:id/status', requireRole('staff', 'admin'), async (req, res) => {
  const { status } = req.body;
  const from = Object.keys(ALLOWED).filter((k) => ALLOWED[k].includes(status));
  if (!from.length) return res.status(400).json({ message: 'Invalid status' });

  const set = { status };
  if (status === 'ready') set.readyAt = new Date();
  if (status === 'collected') set.collectedAt = new Date();
  if (status === 'cancelled') set.cancelledAt = new Date();

  // Atomic transition so a double click (or two staff) cannot apply it twice
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, collegeId: req.user.collegeId, status: { $in: from } },
    { $set: set },
    { new: true }
  );
  if (!order) return res.status(409).json({ message: 'This order has already changed status. Refresh the queue.' });

  if (status === 'cancelled') {
    for (const it of order.items) {
      const m = await MenuItem.findOneAndUpdate({ _id: it.menuItemId, collegeId: order.collegeId }, { $inc: { stock: it.qty } }, { new: true });
      if (m) emitToCollege(order.collegeId, 'menu:item', m);
    }
    await Payment.updateOne({ orderId: order._id }, { status: 'refunded' });
  }

  emitToStaff(order.collegeId, 'order:updated', order);
  emitToUser(order.userId, 'order:updated', order);
  res.json(order);
});

export default router;
