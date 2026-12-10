import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import College from '../models/College.js';
import User from '../models/User.js';
import { protect, requireRole } from '../middleware/auth.js';
import { signToken } from '../utils/token.js';
import { publicUser, publicCollege } from '../utils/serialize.js';
import { emitToCollege } from '../utils/socket.js';

const router = Router();
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const domainRe = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const norm = (d) => String(d || '').trim().toLowerCase().replace(/^@/, '');

async function makeCode(name) {
  const initials = name.split(/\s+/).map((w) => w[0]).join('').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'COL';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 10; i++) {
    const suffix = Array.from(crypto.randomBytes(4)).map((b) => alphabet[b % alphabet.length]).join('');
    const code = `${initials}-${suffix}`;
    if (!(await College.exists({ code }))) return code;
  }
  throw new Error('Could not generate college code');
}

// Public: register a college together with its first admin
router.post('/register', async (req, res) => {
  const b = req.body;
  const name = String(b.collegeName || '').trim();
  const sd = norm(b.studentDomain);
  const fd = norm(b.facultyDomain);
  const adminName = String(b.adminName || '').trim();
  const adminEmail = String(b.adminEmail || '').trim().toLowerCase();

  if (!name || !adminName || !adminEmail || !b.adminPassword) return res.status(400).json({ message: 'Please fill all required fields' });
  if (!emailRe.test(adminEmail)) return res.status(400).json({ message: 'Enter a valid admin email' });
  if (b.adminPassword.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (!domainRe.test(sd) || !domainRe.test(fd)) return res.status(400).json({ message: 'Enter valid email domains, e.g. student.college.edu' });
  if (sd === fd) return res.status(400).json({ message: 'Student and faculty domains must be different' });

  const clash = await College.findOne({ $or: [{ studentDomain: { $in: [sd, fd] } }, { facultyDomain: { $in: [sd, fd] } }] });
  if (clash) return res.status(409).json({ message: 'One of these email domains is already registered' });
  if (await User.findOne({ email: adminEmail })) return res.status(409).json({ message: 'This admin email is already in use' });

  const base = Math.min(60, Math.max(0, Number(b.baseMinutes ?? 5)));
  const per = Math.min(15, Math.max(0, Number(b.perItemMinutes ?? 1)));
  const college = await College.create({
    name, city: String(b.city || '').trim(), code: await makeCode(name),
    studentDomain: sd, facultyDomain: fd,
    baseMinutes: Number.isFinite(base) ? base : 5, perItemMinutes: Number.isFinite(per) ? per : 1,
  });
  let admin;
  try {
    admin = await User.create({ collegeId: college._id, name: adminName, email: adminEmail, password: await bcrypt.hash(b.adminPassword, 10), role: 'admin' });
  } catch (e) {
    await College.findByIdAndDelete(college._id);
    throw e;
  }
  res.status(201).json({ token: signToken(admin), user: publicUser(admin), college: publicCollege(college) });
});

// Public: used by the signup form to show which college/role an email maps to
router.get('/lookup', async (req, res) => {
  const domain = String(req.query.email || '').trim().toLowerCase().split('@')[1];
  if (!domain) return res.status(404).json({ message: 'Not found' });
  const c = await College.findOne({ $or: [{ studentDomain: domain }, { facultyDomain: domain }] });
  if (!c) return res.status(404).json({ message: 'No college is registered for this email domain' });
  res.json({ name: c.name, logo: c.logo, role: c.studentDomain === domain ? 'student' : 'faculty' });
});

router.get('/me', protect, async (req, res) => {
  res.json(publicCollege(await College.findById(req.user.collegeId)));
});

router.put('/me', protect, requireRole('admin'), async (req, res) => {
  const c = await College.findById(req.user.collegeId);
  const { name, city, logo, baseMinutes, perItemMinutes, categories } = req.body;
  if (name !== undefined) {
    if (!String(name).trim()) return res.status(400).json({ message: 'College name cannot be empty' });
    c.name = String(name).trim();
  }
  if (city !== undefined) c.city = String(city).trim();
  if (logo !== undefined) c.logo = logo;
  if (baseMinutes !== undefined) {
    const n = Number(baseMinutes);
    if (!(n >= 0 && n <= 60)) return res.status(400).json({ message: 'Base time must be 0-60 minutes' });
    c.baseMinutes = n;
  }
  if (perItemMinutes !== undefined) {
    const n = Number(perItemMinutes);
    if (!(n >= 0 && n <= 15)) return res.status(400).json({ message: 'Per-item time must be 0-15 minutes' });
    c.perItemMinutes = n;
  }
  if (categories !== undefined) {
    const list = [...new Set((Array.isArray(categories) ? categories : []).map((x) => String(x).trim()).filter(Boolean))];
    if (!list.length) return res.status(400).json({ message: 'Add at least one category' });
    c.categories = list;
  }
  await c.save();
  emitToCollege(c._id, 'college:updated', publicCollege(c));
  res.json(publicCollege(c));
});

export default router;
