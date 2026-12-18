// The Express app. server/index.js runs it locally; api/index.js runs it on Vercel.
import express from 'express';
import { connectDB } from './lib/db.js';
import authRoutes from './routes/auth.js';
import exerciseRoutes from './routes/exercises.js';
import planRoutes, { generateHandler } from './routes/plan.js';
import workoutRoutes from './routes/workouts.js';
import bodyweightRoutes from './routes/bodyweight.js';
import nutritionRoutes from './routes/nutrition.js';

export function createApp({ db = connectDB } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '200kb' }));

  // Quick check that the API is deployed and can reach MongoDB.
  app.get('/api/health', async (req, res) => {
    let database = 'connected';
    try {
      await db();
    } catch (err) {
      database = `not connected: ${err.message}`;
    }
    res.status(database === 'connected' ? 200 : 503)
      .json({ status: database === 'connected' ? 'ok' : 'degraded', database, time: new Date().toISOString() });
  });

  // Routes that don't touch the database.
  app.use('/api/exercises', exerciseRoutes);
  app.post('/api/plan/generate', generateHandler);

  // Everything below needs MongoDB.
  app.use('/api', async (req, res, next) => {
    try {
      await db();
      next();
    } catch (err) {
      next(err.status ? err : Object.assign(new Error('Could not connect to the database.'), { status: 503 }));
    }
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/plan', planRoutes);
  app.use('/api/workouts', workoutRoutes);
  app.use('/api/bodyweight', bodyweightRoutes);
  app.use('/api/nutrition', nutritionRoutes);

  app.use('/api', (req, res) => res.status(404).json({ error: `No API route for ${req.method} ${req.originalUrl}` }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body must be valid JSON.' });
    if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
    const status = err.status ?? 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 && !err.status ? 'Something went wrong on the server.' : err.message, ...(err.errors && { errors: err.errors }) });
  });

  return app;
}
