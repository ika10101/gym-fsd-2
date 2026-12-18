// POST /api/auth/register  { name, email, password }
// POST /api/auth/login     { email, password }
// GET  /api/auth/me
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { badRequest, HttpError } from '../lib/http.js';

const router = Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', async (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const errors = [];
  if (!name || name.length > 60) errors.push('name is required (up to 60 characters)');
  if (!EMAIL.test(email)) errors.push('email must be a valid email address');
  if (password.length < 6) errors.push('password must be at least 6 characters');
  if (errors.length) throw badRequest(errors);

  if (await User.exists({ email })) throw new HttpError(409, 'An account with that email already exists.');
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: signToken(user._id), user });
});

router.post('/login', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Wrong email or password.');
  }
  res.json({ token: signToken(user._id), user });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new HttpError(401, 'Account not found. Please log in again.');
  res.json({ user });
});

export default router;
