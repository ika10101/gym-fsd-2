import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import {
  WEEKDAYS, DAY_NAMES, addDays, formatDate, formatNumber, logSetCount, logVolume, logsBetween,
  schemeText, startOfWeek, toISODate, weekStreak, weekdayKey,
} from '../lib/utils.js';

export default function Dashboard() {
  const { user } = useAuth();
  const { plan, workouts, bodyweight } = useData();
  const now = new Date();
  const todayISO = toISODate(now);
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const weekStart = startOfWeek(now);
  const thisWeek = logsBetween(workouts, weekStart, addDays(weekStart, 6));
  const planned = WEEKDAYS.filter((d) => plan[d].items.length).length;
  const volume = thisWeek.reduce((t, l) => t + logVolume(l), 0);
  const lastBw = bodyweight.at(-1);
  const streak = weekStreak(workouts);
  const today = plan[weekdayKey(now)];
  const loggedToday = workouts.some((l) => l.date === todayISO);
  const loggedDates = new Set(workouts.map((l) => l.date));
  const recent = workouts.slice(-4).reverse();

  return (
    <>
      <div className="page-head">
        <div>
          <p className="date-line">{now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>{greeting}, {user.name.split(' ')[0]}</h1>
        </div>
        <Link className="btn btn-primary" to="/log">+ Log a workout</Link>
      </div>

      <div className="stats">
        <div className="stat"><div className="stat-label">Workouts this week</div>
          <div className="stat-value">{thisWeek.length}<small>/ {planned || '–'} planned</small></div></div>
        <div className="stat"><div className="stat-label">Week streak</div>
          <div className="stat-value">{streak}<small>{streak === 1 ? 'week' : 'weeks'}</small></div></div>
        <div className="stat"><div className="stat-label">Volume this week</div>
          <div className="stat-value">{formatNumber(volume)}<small>kg</small></div></div>
        <div className="stat"><div className="stat-label">Body weight</div>
          <div className="stat-value">{lastBw ? formatNumber(lastBw.kg, 1) : '–'}<small>kg</small></div></div>
      </div>

      <div className="grid-2">
        <article className="card">
          <div className="card-head">
            <h2>Today's workout</h2>
            <Link className="link" to="/planner">Edit plan</Link>
          </div>
          {today.items.length ? (
            <>
              <h3>{today.title} {loggedToday && <span className="badge">Done ✓</span>}</h3>
              <ul className="workout-list">
                {today.items.map((i, n) => (
                  <li key={n}><span>{i.name}</span><span className="scheme">{schemeText(i)}</span></li>
                ))}
              </ul>
              <Link className="btn btn-primary" to="/log" state={{ loadToday: true }}>
                {loggedToday ? 'Log another session' : 'Start this workout'}
              </Link>
            </>
          ) : (
            <div className="empty">
              <strong>Rest day</strong>
              <span>Nothing planned for today. Recover well, or add something in the planner.</span>
              <Link className="btn" to="/planner">Open planner</Link>
            </div>
          )}
        </article>

        <article className="card">
          <div className="card-head">
            <h2>Recent sessions</h2>
            <Link className="link" to="/log">See all</Link>
          </div>
          {recent.length ? recent.map((l) => (
            <div className="session" key={l.id}>
              <div>
                <strong>{l.title || 'Workout'}</strong>
                <div className="session-meta">{formatDate(l.date)} · {l.exercises.length} exercises · {logSetCount(l)} sets</div>
              </div>
              <span className="badge">{formatNumber(logVolume(l))} kg</span>
            </div>
          )) : (
            <div className="empty"><span>No workouts logged yet.</span><Link className="btn" to="/log">Log your first workout</Link></div>
          )}
        </article>
      </div>

      <article className="card">
        <div className="card-head"><h2>This week</h2></div>
        <div className="week-strip">
          {WEEKDAYS.map((d, i) => {
            const date = addDays(weekStart, i);
            const iso = toISODate(date);
            const done = loggedDates.has(iso);
            return (
              <div key={d} className={`day-pill${iso === todayISO ? ' today' : ''}${done ? ' done' : ''}`} title={plan[d].title}>
                <span className="d">{DAY_NAMES[d].slice(0, 3)} {date.getDate()}</span>
                <span className="t">{done ? 'Done ✓' : plan[d].title}</span>
              </div>
            );
          })}
        </div>
      </article>
    </>
  );
}
