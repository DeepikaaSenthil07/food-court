import dns from 'node:dns';

dns.setServers(['1.1.1.1', '8.8.8.8']);

import 'dotenv/config';
import 'express-async-errors';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';

import { setIO } from './utils/socket.js';
import User from './models/User.js';
import authRoutes from './routes/auth.js';
import collegeRoutes from './routes/colleges.js';
import staffRoutes from './routes/staff.js';
import menuRoutes from './routes/menu.js';
import uploadRoutes from './routes/upload.js';
import orderRoutes from './routes/orders.js';
import feedbackRoutes from './routes/feedback.js';
import reportRoutes from './routes/reports.js';

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
  console.error('Missing MONGODB_URI or JWT_SECRET in environment.');
  process.exit(1);
}

const origins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

const app = express();
app.set('trust proxy', 1); // Render sits behind a proxy
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: origins } });
setIO(io);

// Socket auth: every socket joins rooms scoped to its own college
io.use(async (socket, next) => {
  try {
    const payload = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id).select('collegeId role');
    if (!user) return next(new Error('unauthorized'));
    socket.user = user;
    next();
  } catch {
    next(new Error('unauthorized'));
  }
});
io.on('connection', (socket) => {
  const { _id, collegeId, role } = socket.user;
  socket.join(`college:${collegeId}`);
  socket.join(`user:${_id}`);
  if (role === 'staff' || role === 'admin') socket.join(`staff:${collegeId}`);
});

app.use(helmet());
app.use(cors({ origin: origins }));
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => res.send('Campus Food Court API is running'));
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/colleges', collegeRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/reports', reportRoutes);

app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// Central error handler
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  }
  if (err.code === 11000) return res.status(409).json({ message: 'That value is already in use' });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Image must be under 3 MB' });
  if (err.message === 'Only images allowed') return res.status(400).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected');
    server.listen(PORT, () => console.log(`Server listening on ${PORT}`));
  })
  .catch((e) => {
    console.error('MongoDB connection failed:', e.message);
    process.exit(1);
  });
