// API tests: the Express app against a throwaway in-memory MongoDB.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { createApp } from '../server/app.js';
import { connectDB } from '../server/lib/db.js';
import { generatePlan } from '../server/lib/planner.js';
import { EXERCISES } from '../server/lib/exercises.js';

let mongo;
let app;

before(async () => {
  delete process.env.JWT_SECRET; // the login secret is derived from the database link
  mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri();
  process.env.MONGODB_URI = uri;
  app = createApp({ db: () => connectDB(uri) });
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

async function signUp(email = `u${Date.now()}${Math.random()}@test.dev`) {
  const res = await request(app).post('/api/auth/register').send({ name: 'Asha Rao', email, password: 'secret12' });
  assert.equal(res.status, 201);
  return { token: res.body.token, auth: { Authorization: `Bearer ${res.body.token}` }, user: res.body.user };
}

describe('public routes', () => {
  test('health check', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  test('exercise library and filters', async () => {
    const all = await request(app).get('/api/exercises');
    assert.equal(all.body.count, EXERCISES.length);
    const chest = await request(app).get('/api/exercises?muscle=chest&equipment=bodyweight');
    assert.ok(chest.body.count > 0);
    assert.ok(chest.body.exercises.every((e) => e.muscle === 'chest' && e.equipment === 'bodyweight'));
    assert.equal((await request(app).get('/api/exercises/push-up')).body.name, 'Push-up');
    assert.equal((await request(app).get('/api/exercises/nope')).status, 404);
  });

  test('plan generator validates input', async () => {
    const ok = await request(app).post('/api/plan/generate').send({ goal: 'muscle', daysPerWeek: 4, level: 'beginner', equipment: 'gym' });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.summary.split, 'Upper / Lower');
    const bad = await request(app).post('/api/plan/generate').send({ daysPerWeek: 9 });
    assert.equal(bad.status, 400);
    const badJson = await request(app).post('/api/plan/generate').set('Content-Type', 'application/json').send('{oops');
    assert.equal(badJson.status, 400);
  });

  test('every generator combination gives a full, valid week', () => {
    for (const goal of ['strength', 'muscle', 'fat_loss', 'general']) {
      for (const daysPerWeek of [2, 3, 4, 5, 6]) {
        for (const level of ['beginner', 'intermediate', 'advanced']) {
          for (const equipment of ['gym', 'home', 'bodyweight']) {
            const { plan } = generatePlan({ goal, daysPerWeek, level, equipment });
            const days = Object.values(plan).filter((d) => d.items.length);
            assert.equal(days.length, daysPerWeek);
            for (const d of days) {
              assert.ok(d.items.length >= 5, `${goal}/${daysPerWeek}/${level}/${equipment}: ${d.title} too short`);
              assert.equal(new Set(d.items.map((i) => i.exerciseId)).size, d.items.length);
            }
          }
        }
      }
    }
  });

  test('nutrition maths (Mifflin–St Jeor)', async () => {
    const res = await request(app).post('/api/nutrition')
      .send({ weightKg: 70, heightCm: 170, age: 25, sex: 'female', activity: 'moderate', goal: 'maintain' });
    assert.equal(res.status, 200);
    assert.equal(res.body.bmr, 1477);
    assert.equal(res.body.tdee, 2289);
    assert.equal((await request(app).post('/api/nutrition').send({ weightKg: 5 })).status, 400);
  });

  test('unknown API route is a JSON 404', async () => {
    const res = await request(app).get('/api/nothing-here');
    assert.equal(res.status, 404);
    assert.match(res.body.error, /No API route/);
  });
});

describe('accounts', () => {
  test('register, log in, and fetch the current user', async () => {
    const email = 'login@test.dev';
    const { user } = await signUp(email);
    assert.equal(user.email, email);
    assert.equal(user.passwordHash, undefined);

    assert.equal((await request(app).post('/api/auth/register').send({ name: 'X', email, password: 'secret12' })).status, 409);
    assert.equal((await request(app).post('/api/auth/login').send({ email, password: 'wrong' })).status, 401);

    const login = await request(app).post('/api/auth/login').send({ email: 'LOGIN@test.dev', password: 'secret12' });
    assert.equal(login.status, 200);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    assert.equal(me.body.user.name, 'Asha Rao');
  });

  test('register validates input', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: '', email: 'bad', password: '1' });
    assert.equal(res.status, 400);
    assert.equal(res.body.errors.length, 3);
  });

  test('private routes need a valid token', async () => {
    assert.equal((await request(app).get('/api/workouts')).status, 401);
    assert.equal((await request(app).get('/api/plan').set('Authorization', 'Bearer junk')).status, 401);
  });
});

describe('user data', () => {
  test('save and load the weekly plan', async () => {
    const { auth } = await signUp();
    const empty = await request(app).get('/api/plan').set(auth);
    assert.equal(empty.body.plan.mon.title, 'Rest');

    const generated = generatePlan({ goal: 'strength', daysPerWeek: 3, level: 'beginner', equipment: 'home' });
    const saved = await request(app).put('/api/plan').set(auth).send(generated);
    assert.equal(saved.status, 200);
    const loaded = await request(app).get('/api/plan').set(auth);
    assert.equal(loaded.body.plan.mon.items.length, generated.plan.mon.items.length);
    assert.equal(loaded.body.summary.split, 'Full Body x3');
  });

  test('log, list and delete workouts; users cannot see each other’s', async () => {
    const a = await signUp();
    const b = await signUp();
    const bad = await request(app).post('/api/workouts').set(a.auth).send({ date: '2026-01-05', exercises: [] });
    assert.equal(bad.status, 400);

    const created = await request(app).post('/api/workouts').set(a.auth).send({
      date: '2026-01-05', title: 'Push', exercises: [{ name: 'Bench', sets: [{ reps: 5, weight: 60 }, { reps: 0, weight: 60 }] }],
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.workout.exercises[0].sets.length, 1); // empty set dropped

    assert.equal((await request(app).get('/api/workouts').set(a.auth)).body.workouts.length, 1);
    assert.equal((await request(app).get('/api/workouts').set(b.auth)).body.workouts.length, 0);
    assert.equal((await request(app).delete(`/api/workouts/${created.body.workout.id}`).set(b.auth)).status, 404);
    assert.equal((await request(app).delete(`/api/workouts/${created.body.workout.id}`).set(a.auth)).status, 204);
  });

  test('body weight: one entry per day', async () => {
    const { auth } = await signUp();
    await request(app).put('/api/bodyweight/2026-02-01').set(auth).send({ kg: 70.24 });
    await request(app).put('/api/bodyweight/2026-02-01').set(auth).send({ kg: 69.8 });
    await request(app).put('/api/bodyweight/2026-02-02').set(auth).send({ kg: 69.5 });
    const list = await request(app).get('/api/bodyweight').set(auth);
    assert.deepEqual(list.body.entries, [{ date: '2026-02-01', kg: 69.8 }, { date: '2026-02-02', kg: 69.5 }]);
    assert.equal((await request(app).put('/api/bodyweight/2026-02-03').set(auth).send({ kg: 900 })).status, 400);
    assert.equal((await request(app).delete('/api/bodyweight/2026-02-02').set(auth)).status, 204);
  });

  test('nutrition saves the profile when logged in', async () => {
    const { auth } = await signUp();
    const details = { weightKg: 80, heightCm: 180, age: 30, sex: 'male', activity: 'light', goal: 'gain' };
    await request(app).post('/api/nutrition').set(auth).send(details);
    const me = await request(app).get('/api/auth/me').set(auth);
    assert.deepEqual(me.body.user.profile, details);
  });
});
