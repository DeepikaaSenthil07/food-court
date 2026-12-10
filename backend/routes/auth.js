import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import College from '../models/College.js';
import { protect } from '../middleware/auth.js';
import { signToken } from '../utils/token.js';
import { publicUser, publicCollege } from '../utils/serialize.js';
import { sendMail } from '../utils/mailer.js';

const router = Router();
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false });
router.use(limiter);

// Student / faculty self sign-up. The role comes from the email domain.
router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  const e = String(email).trim().toLowerCase();
  if (!emailRe.test(e)) return res.status(400).json({ message: 'Enter a valid email' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

  const domain = e.split('@')[1];
  const college = await College.findOne({ $or: [{ studentDomain: domain }, { facultyDomain: domain }] });
  if (!college) return res.status(400).json({ message: 'No college is registered for this email domain' });
  const role = college.studentDomain === domain ? 'student' : 'faculty';

  if (await User.findOne({ email: e })) return res.status(409).json({ message: 'An account with this email already exists' });
  const user = await User.create({ collegeId: college._id, name: name.trim(), email: e, password: await bcrypt.hash(password, 10), role });
  res.status(201).json({ token: signToken(user), user: publicUser(user), college: publicCollege(college) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });
  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  const college = await College.findById(user.collegeId);
  res.json({ token: signToken(user), user: publicUser(user), college: publicCollege(college) });
});

router.get('/me', protect, async (req, res) => {
  const college = await College.findById(req.user.collegeId);
  res.json({ user: publicUser(req.user), college: publicCollege(college) });
});

router.post('/forgot', async (req, res) => {
  const generic = { message: 'If that email is registered, a reset link has been sent.' };
  const user = await User.findOne({ email: String(req.body.email || '').trim().toLowerCase() });
  if (!user) return res.json(generic);

  const token = crypto.randomBytes(32).toString('hex');
  user.resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
  user.resetExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  const base = (process.env.CLIENT_URL || '').split(',')[0].trim().replace(/\/$/, '');
  const link = `${base}/reset-password/${token}`;
  try {
    await sendMail({ to: user.email, subject: 'Reset your password', text: `Use this link within 30 minutes to reset your password:\n${link}` });
  } catch (err) {
    console.error('Mail failed:', err.message);
  }
  res.json(generic);
});

router.post('/reset/:token', async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  const hash = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({ resetTokenHash: hash, resetExpires: { $gt: new Date() } }).select('+password +resetTokenHash +resetExpires');
  if (!user) return res.status(400).json({ message: 'Reset link is invalid or has expired' });
  user.password = await bcrypt.hash(password, 10);
  user.resetTokenHash = undefined;
  user.resetExpires = undefined;
  await user.save();
  res.json({ message: 'Password updated. You can log in now.' });
});

export default router;
