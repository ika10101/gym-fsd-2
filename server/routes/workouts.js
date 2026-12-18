// GET    /api/workouts          -> all of the user's workouts, oldest first
// POST   /api/workouts          { date, title, duration, notes, exercises: [{ name, sets: [{ reps, weight }] }] }
// DELETE /api/workouts/:id
import { Router } from 'express';
import mongoose from 'mongoose';
import { Workout } from '../models/Workout.js';
import { requireAuth } from '../middleware/auth.js';
import { badRequest, HttpError, isISODate } from '../lib/http.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const workouts = await Workout.find({ user: req.userId }).sort({ date: 1, createdAt: 1 });
  res.json({ workouts });
});

router.post('/', async (req, res) => {
  const b = req.body ?? {};
  const errors = [];
  if (!isISODate(b.date)) errors.push('date must be YYYY-MM-DD');
  const exercises = (Array.isArray(b.exercises) ? b.exercises : [])
    .map((e) => ({
      name: String(e?.name ?? '').trim(),
      sets: (Array.isArray(e?.sets) ? e.sets : [])
        .map((s) => ({ reps: Math.round(Number(s?.reps)) || 0, weight: Number(s?.weight) || 0 }))
        .filter((s) => s.reps > 0),
    }))
    .filter((e) => e.name && e.sets.length);
  if (!exercises.length) errors.push('add at least one exercise with a name and a set with reps');
  if (errors.length) throw badRequest(errors);

  const workout = await Workout.create({
    user: req.userId,
    date: b.date,
    title: String(b.title ?? '').trim() || 'Workout',
    duration: Number(b.duration) || null,
    notes: String(b.notes ?? '').trim(),
    exercises,
  });
  res.status(201).json({ workout });
});

router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Workout not found.');
  const deleted = await Workout.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!deleted) throw new HttpError(404, 'Workout not found.');
  res.status(204).end();
});

export default router;
