import { Router } from 'express';
import Feedback from '../models/Feedback.js';
import Order from '../models/Order.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.post('/', requireRole('student', 'faculty'), async (req, res) => {
  const rating = parseInt(req.body.rating, 10);
  if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ message: 'Choose a rating from 1 to 5' });
  const order = await Order.findOne({ _id: req.body.orderId, userId: req.user._id, status: 'collected' });
  if (!order) return res.status(404).json({ message: 'You can review an order only after collecting it' });
  if (order.feedbackGiven) return res.status(409).json({ message: 'Feedback already submitted for this order' });
  const fb = await Feedback.create({
    collegeId: order.collegeId, orderId: order._id, userId: req.user._id,
    orderNumber: order.orderNumber, customerName: order.customerName,
    rating, comment: String(req.body.comment || '').trim().slice(0, 500),
  });
  order.feedbackGiven = true;
  await order.save();
  res.status(201).json(fb);
});

// Staff/admin: list + summary. ?type=positive (4-5) | negative (1-2)
router.get('/', requireRole('staff', 'admin'), async (req, res) => {
  const filter = { collegeId: req.user.collegeId };
  if (req.query.type === 'positive') filter.rating = { $gte: 4 };
  if (req.query.type === 'negative') filter.rating = { $lte: 2 };
  const [list, stats] = await Promise.all([
    Feedback.find(filter).sort('-createdAt').limit(200),
    Feedback.aggregate([
      { $match: { collegeId: req.user.collegeId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 },
          positive: { $sum: { $cond: [{ $gte: ['$rating', 4] }, 1, 0] } },
          negative: { $sum: { $cond: [{ $lte: ['$rating', 2] }, 1, 0] } } } },
    ]),
  ]);
  const s = stats[0] || { avg: 0, count: 0, positive: 0, negative: 0 };
  res.json({ list, summary: { avg: s.avg || 0, count: s.count, positive: s.positive, negative: s.negative } });
});

export default router;
