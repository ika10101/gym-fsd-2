// Checks the "Authorization: Bearer <token>" header and puts the user id on req.userId.
import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { HttpError } from '../lib/http.js';
import { databaseUri } from '../lib/db.js';

// JWT_SECRET is optional: without it, a secret is derived from the (private) database link,
// so the only setting a deployment needs is the MongoDB connection string.
export function jwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const uri = databaseUri();
  if (!uri) throw new HttpError(500, 'No MongoDB connection string found. Connect MongoDB Atlas in Vercel (Storage tab), then redeploy.');
  return createHash('sha256').update(`fitjournal-jwt:${uri}`).digest('hex');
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
