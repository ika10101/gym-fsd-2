// Checks the "Authorization: Bearer <token>" header and puts the user id on req.userId.
import jwt from 'jsonwebtoken';
import { HttpError } from '../lib/http.js';

export function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new HttpError(500, 'JWT_SECRET is not set. Add it to .env or your Vercel project settings.');
  return secret;
}

export function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, jwtSecret(), { expiresIn: '30d' });
}

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new HttpError(401, 'Please log in.'));
  try {
    req.userId = jwt.verify(token, jwtSecret()).sub;
    next();
  } catch (err) {
    next(err instanceof HttpError ? err : new HttpError(401, 'Your session has expired. Please log in again.'));
  }
}
