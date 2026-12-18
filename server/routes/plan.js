// POST /api/plan/generate  { goal, daysPerWeek, level, equipment }  -> plan (not saved)
// GET  /api/plan            -> the user's saved weekly plan
// PUT  /api/plan            { plan, summary }  -> replace the saved plan
import { Router } from 'express';
import { generatePlan, validatePlanInput, WEEKDAYS } from '../lib/planner.js';
import { Plan } from '../models/Plan.js';
import { requireAuth } from '../middleware/auth.js';
import { badRequest } from '../lib/http.js';

const router = Router();

// Public: works without an account and without the database.
export function generateHandler(req, res) {
  const { errors, input } = validatePlanInput(req.body ?? {});
  if (errors.length) throw badRequest(errors);
  res.json(generatePlan(input));
}

router.get('/', requireAuth, async (req, res) => {
  const plan = await Plan.findOne({ user: req.userId }) ?? new Plan({ user: req.userId });
  res.json(plan);
});

router.put('/', requireAuth, async (req, res) => {
  const body = req.body ?? {};
  if (!body.plan || typeof body.plan !== 'object') throw badRequest(['plan must be an object with a key per weekday']);
  const days = {};
  for (const d of WEEKDAYS) {
    const day = body.plan[d] ?? {};
    const items = Array.isArray(day.items) ? day.items : [];
    days[d] = { title: String(day.title || (items.length ? 'Workout' : 'Rest')).slice(0, 40), items };
  }
  const plan = await Plan.findOneAndUpdate(
    { user: req.userId },
    { days, summary: body.summary ?? null },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  );
  res.json(plan);
});

export default router;
