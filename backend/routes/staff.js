import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { protect, requireRole } from '../middleware/auth.js';
import { publicUser } from '../utils/serialize.js';

const router = Router();
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
router.use(protect, requireRole('admin'));

router.get('/', async (req, res) => {
  const list = await User.find({ collegeId: req.user.collegeId, role: 'staff' }).sort('name');
  res.json(list.map(publicUser));
});

router.post('/', async (req, res) => {
  const { name, email, password } = req.body;
  const e = String(email || '').trim().toLowerCase();
  if (!name?.trim() || !emailRe.test(e)) return res.status(400).json({ message: 'Enter a name and a valid email' });
  if (!password || password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (await User.findOne({ email: e })) return res.status(409).json({ message: 'This email is already in use' });
  const u = await User.create({ collegeId: req.user.collegeId, name: name.trim(), email: e, password: await bcrypt.hash(password, 10), role: 'staff' });
  res.status(201).json(publicUser(u));
});

router.delete('/:id', async (req, res) => {
  const u = await User.findOneAndDelete({ _id: req.params.id, collegeId: req.user.collegeId, role: 'staff' });
  if (!u) return res.status(404).json({ message: 'Staff member not found' });
  res.json({ ok: true });
});

export default router;
