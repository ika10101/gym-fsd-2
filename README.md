# The Fit Journal (MERN)

A gym planner built with the **MERN stack**: **M**ongoDB, **E**xpress, **R**eact and **N**ode.js.
You create an account, generate a weekly training plan, browse exercises with photo demos, log
workouts, track progress and work out nutrition targets. Everything you save is stored in MongoDB
under your account, so it follows you to any device.

## What it does

| Page | What you can do |
|---|---|
| **Log in / Sign up** | Create an account (name, email, password). Passwords are hashed with bcrypt; a signed JWT keeps you logged in for 30 days. |
| **Dashboard** | Greeting, workouts this week vs. planned, week streak, weekly volume, latest body weight, today's workout, recent sessions and a 7-day strip. |
| **Planner** | Answer four questions (goal, days per week, experience, equipment) to get a full week. Then edit it: rename days, change sets and reps, reorder, remove or add exercises. Saved to MongoDB automatically. |
| **Exercises** | 74 exercises, searchable and filterable by muscle, equipment and level. Each card has a looping photo demo (start ↔ finish), instructions, "Add to plan" and a video link. |
| **Log workout** | Record date, sets, reps and weight for each exercise, or load today's plan in one click. History shows every session with its best set and total volume. |
| **Progress** | Estimated one-rep max over time (Epley formula), weekly volume for the last 8 weeks, body-weight chart and a personal-records table. |
| **Nutrition** | BMI, BMR (Mifflin–St Jeor), maintenance calories, a daily target for your goal, macros and water. Your details are saved to your profile. |

## How it works

```
 React (Vite)                Express API (Node.js)                    MongoDB
 ───────────                 ─────────────────────                    ───────
 pages + context   fetch →   /api/auth        register, login, me  →  users
 (BrowserRouter)   + JWT     /api/plan        get, save, generate  →  plans
                             /api/workouts    list, add, delete    →  workouts
                             /api/bodyweight  list, set, delete    →  bodyweights
                             /api/exercises   library (in code)
                             /api/nutrition   calculator
```

- **Frontend:** React 19 single-page app built with Vite. React Router handles pages; three
  contexts hold the logged-in user (`AuthContext`), their data (`DataContext`) and toasts.
- **Backend:** one Express 5 app (`server/app.js`). Locally it runs as a normal server; on Vercel
  the same app runs as a serverless function (`api/index.js`).
- **Database:** Mongoose models for users, plans, workouts and body weight. Every query is
  filtered by the logged-in user's id, so users only ever see their own data.
- **Plan generator:** a rule-based generator. It picks a split from the number of days
  (full body, upper/lower or push/pull/legs), sets and reps from the goal, then fills each
  session muscle by muscle with exercises that match the equipment and level, with no
  duplicates and rotation for variety. See `server/lib/planner.js`.

## Tech stack

- **MongoDB** (Atlas) with **Mongoose**
- **Express 5** on **Node.js 20+**
- **React 19**, **React Router 7**, **Vite**
- **bcryptjs** for password hashing, **jsonwebtoken** for login tokens
- Charts drawn on `<canvas>` by hand, no chart library
- Tests: Node's built-in test runner, **supertest** and **mongodb-memory-server-core**

## Project structure

```
api/index.js              Vercel serverless entry (wraps the Express app)
server/
  app.js                  Express app: middleware, routes, error handling
  index.js                Local server (API + built React app)
  lib/                    db connection, planner, nutrition maths, exercise data
  middleware/auth.js      JWT check for private routes
  models/                 User, Plan, Workout, BodyWeight (Mongoose)
  routes/                 auth, plan, workouts, bodyweight, exercises, nutrition
client/
  index.html, vite.config.js
  public/media/           exercise photos
  src/
    main.jsx, App.jsx     entry and routes
    context/              Auth, Data and Toast contexts
    components/           Layout, Chart, ExerciseDemo, AddExerciseDialog
    pages/                AuthPage, Dashboard, Planner, Exercises, LogWorkout, Progress, Nutrition
    lib/                  api client, chart drawing, date and maths helpers
tests/api.test.js         API tests against an in-memory MongoDB
vercel.json               build settings and URL rewrites
```

## Deploying on Vercel

The app needs one setting: **`MONGODB_URI`**, the link to a MongoDB database. The easiest way
is to let Vercel create a free MongoDB Atlas database and fill in that setting for you.

1. **Import the repo.** In Vercel, choose *Add New → Project*, pick this repository and
   click *Deploy*. Leave the framework preset as *Other*. The build settings come from `vercel.json`.
2. **Add the database.** Open the project, go to the **Storage** tab, click **Create Database**
   (or *Browse Marketplace*), choose **MongoDB Atlas** and follow the prompts. Choose the
   free plan and the region nearest you, and connect it to this project. Vercel adds
   `MONGODB_URI` to the project automatically.
3. **Redeploy.** Go to *Deployments*, open the menu (⋯) on the latest one and choose **Redeploy**,
   so the app picks up the new setting.
4. **Check it.** Open `https://<your-app>.vercel.app/api/health`. It should say
   `"database": "connected"`. Then open the site and create an account.

<details>
<summary>Using your own Atlas account instead</summary>

Create a free M0 cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas), add a database user,
and allow `0.0.0.0/0` under *Network Access*. Then copy the `mongodb+srv://…` connection string
(*Connect → Drivers*) into a `MONGODB_URI` environment variable in Vercel (*Settings →
Environment Variables*) and redeploy.
</details>

`JWT_SECRET` (any long random string) is optional. If it isn't set, the login-token secret is
derived from `MONGODB_URI`.

## Running locally (optional)

```bash
npm install
cp .env.example .env      # then fill in MONGODB_URI
npm run dev               # API on :5000, React on http://localhost:5173
```

`npm run build && npm start` serves the built app and API together on port 5000.

## API

All bodies are JSON. Private routes need `Authorization: Bearer <token>`.

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | – | API and database status |
| POST | `/api/auth/register` | – | `{ name, email, password }` → `{ token, user }` |
| POST | `/api/auth/login` | – | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | ✓ | Current user |
| GET | `/api/exercises` | – | Library; filter with `?muscle=&equipment=&level=&q=` |
| GET | `/api/exercises/:id` | – | One exercise |
| POST | `/api/plan/generate` | – | `{ goal, daysPerWeek, level, equipment }` → plan (not saved) |
| GET | `/api/plan` | ✓ | Saved weekly plan |
| PUT | `/api/plan` | ✓ | `{ plan, summary }` replaces the saved plan |
| GET | `/api/workouts` | ✓ | All workouts, oldest first |
| POST | `/api/workouts` | ✓ | `{ date, title, duration, notes, exercises: [{ name, sets: [{ reps, weight }] }] }` |
| DELETE | `/api/workouts/:id` | ✓ | Delete a workout |
| GET | `/api/bodyweight` | ✓ | Body-weight entries |
| PUT | `/api/bodyweight/:date` | ✓ | `{ kg }` adds or replaces that day's weight |
| DELETE | `/api/bodyweight/:date` | ✓ | Delete an entry |
| POST | `/api/nutrition` | – | `{ weightKg, heightCm, age, sex, activity, goal }` → targets (saved to profile when logged in) |

Example:

```bash
curl -X POST https://<your-app>.vercel.app/api/plan/generate \
  -H "Content-Type: application/json" \
  -d '{"goal":"muscle","daysPerWeek":4,"level":"beginner","equipment":"gym"}'
```

Errors come back as `{ "error": "message" }` with a 400, 401, 404, 409 or 503 status.

## Tests

```bash
npm test
```

13 tests start a throwaway MongoDB in memory and cover sign-up and login, token checks, saving
plans, workouts and body weight, users not seeing each other's data, input validation, the
nutrition maths and all 180 plan-generator combinations.

## Credits

- Exercise photos: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain)
  and [Wikimedia Commons](https://commons.wikimedia.org) (credited on each photo).
- Font: [Nunito](https://fonts.google.com/specimen/Nunito).
- Colours: [Color Hunt palette](https://colorhunt.co/palette/774d78af8eb1b7d0ccf1e3c4).
