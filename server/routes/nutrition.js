// POST /api/nutrition  { weightKg, heightCm, age, sex, activity, goal }
// When logged in, the details are also saved to the user's profile.
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { calculateNutrition, validateNutritionInput } from '../lib/nutrition.js';
import { User } from '../models/User.js';
import { badRequest } from '../lib/http.js';

const router = Router();

router.post('/', async (req, res) => {
  const { errors, input } = validateNutritionInput(req.body ?? {});
  if (errors.length) throw badRequest(errors);
  const result = calculateNutrition(input);

  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme === 'Bearer' && token && process.env.JWT_SECRET) {
    try {
      const { sub } = jwt.verify(token, process.env.JWT_SECRET);
      await User.updateOne({ _id: sub }, { profile: input });
    } catch { /* saving the profile is optional */ }
  }
  res.json(result);
});

export default router;
