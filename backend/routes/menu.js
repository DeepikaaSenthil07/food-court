import { Router } from 'express';
import MenuItem from '../models/MenuItem.js';
import { protect, requireRole } from '../middleware/auth.js';
import { emitToCollege } from '../utils/socket.js';

const router = Router();
router.use(protect);

const clean = (b) => ({
  name: String(b.name || '').trim(),
  description: String(b.description || '').trim(),
  price: Number(b.price),
  image: b.image || '',
  category: String(b.category || '').trim() || 'General',
  isVeg: !(b.isVeg === false || b.isVeg === 'false'),
  addOns: (Array.isArray(b.addOns) ? b.addOns : [])
    .map((a) => ({ name: String(a.name || '').trim(), price: Math.max(0, Number(a.price) || 0) }))
    .filter((a) => a.name),
  stock: Math.max(0, parseInt(b.stock, 10) || 0),
  isAvailable: b.isAvailable !== false && b.isAvailable !== 'false',
});

const valid = (d) => (!d.name ? 'Item name is required' : !Number.isFinite(d.price) || d.price < 0 ? 'Enter a valid price' : null);

router.get('/', async (req, res) => {
  res.json(await MenuItem.find({ collegeId: req.user.collegeId }).sort({ category: 1, name: 1 }));
});

router.post('/', requireRole('admin', 'staff'), async (req, res) => {
  const data = clean(req.body);
  const err = valid(data);
  if (err) return res.status(400).json({ message: err });
  const item = await MenuItem.create({ ...data, collegeId: req.user.collegeId });
  emitToCollege(req.user.collegeId, 'menu:item', item);
  res.status(201).json(item);
});

router.put('/:id', requireRole('admin', 'staff'), async (req, res) => {
  const item = await MenuItem.findOne({ _id: req.params.id, collegeId: req.user.collegeId });
  if (!item) return res.status(404).json({ message: 'Item not found' });
  const data = clean({ ...item.toObject(), ...req.body });
  const err = valid(data);
  if (err) return res.status(400).json({ message: err });
  Object.assign(item, data);
  await item.save();
  emitToCollege(req.user.collegeId, 'menu:item', item);
  res.json(item);
});

// Quick availability / stock update used by the food court in-charge
router.patch('/:id/availability', requireRole('admin', 'staff'), async (req, res) => {
  const item = await MenuItem.findOne({ _id: req.params.id, collegeId: req.user.collegeId });
  if (!item) return res.status(404).json({ message: 'Item not found' });
  if (req.body.stock !== undefined) item.stock = Math.max(0, parseInt(req.body.stock, 10) || 0);
  if (req.body.isAvailable !== undefined) item.isAvailable = !!req.body.isAvailable;
  await item.save();
  emitToCollege(req.user.collegeId, 'menu:item', item);
  res.json(item);
});

router.delete('/:id', requireRole('admin', 'staff'), async (req, res) => {
  const item = await MenuItem.findOneAndDelete({ _id: req.params.id, collegeId: req.user.collegeId });
  if (!item) return res.status(404).json({ message: 'Item not found' });
  emitToCollege(req.user.collegeId, 'menu:removed', { id: item._id });
  res.json({ ok: true });
});

export default router;
