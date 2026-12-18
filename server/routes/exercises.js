// GET /api/exercises?muscle=chest&equipment=dumbbell&level=beginner&q=press
// GET /api/exercises/:id
import { Router } from 'express';
import { EXERCISES, MUSCLES, EQUIPMENT, LEVELS } from '../lib/exercises.js';
import { HttpError } from '../lib/http.js';

const router = Router();

router.get('/', (req, res) => {
  const { muscle, equipment, level, q } = req.query;
  const text = String(q ?? '').trim().toLowerCase();
  const exercises = EXERCISES.filter((e) =>
    (!muscle || e.muscle === muscle) &&
    (!equipment || e.equipment === equipment) &&
    (!level || e.level === level) &&
    (!text || e.name.toLowerCase().includes(text) || e.muscle.includes(text)));
  res.set('Cache-Control', 'public, max-age=300, s-maxage=86400');
  res.json({ count: exercises.length, filters: { muscles: MUSCLES, equipment: EQUIPMENT, levels: LEVELS }, exercises });
});

router.get('/:id', (req, res) => {
  const found = EXERCISES.find((e) => e.id === req.params.id);
  if (!found) throw new HttpError(404, `No exercise with id "${req.params.id}"`);
  res.json(found);
});

export default router;
