// GET    /api/bodyweight        -> entries, oldest first
// PUT    /api/bodyweight/:date  { kg }  -> add or replace that day's weight
// DELETE /api/bodyweight/:date
import { Router } from 'express';
import { BodyWeight } from '../models/BodyWeight.js';
import { requireAuth } from '../middleware/auth.js';
import { badRequest, HttpError, isISODate } from '../lib/http.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  res.json({ entries: await BodyWeight.find({ user: req.userId }).sort({ date: 1 }) });
});

router.put('/:date', async (req, res) => {
  const { date } = req.params;
  const kg = Math.round(Number(req.body?.kg) * 10) / 10;
  const errors = [];
  if (!isISODate(date)) errors.push('date must be YYYY-MM-DD');
  if (!(kg >= 25 && kg <= 350)) errors.push('kg must be between 25 and 350');
  if (errors.length) throw badRequest(errors);
  const entry = await BodyWeight.findOneAndUpdate({ user: req.userId, date }, { kg }, { upsert: true, returnDocument: 'after' });
  res.json({ entry });
});

router.delete('/:date', async (req, res) => {
  const deleted = await BodyWeight.findOneAndDelete({ user: req.userId, date: req.params.date });
  if (!deleted) throw new HttpError(404, 'No entry for that date.');
  res.status(204).end();
});

export default router;
