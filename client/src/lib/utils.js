// Small shared helpers.

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const DAY_NAMES = {
  mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday',
};

// Dates are kept as local "YYYY-MM-DD" strings so time zones never shift them.
export function toISODate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const weekdayKey = (date = new Date()) => WEEKDAYS[(date.getDay() + 6) % 7];

// Monday of the week that contains `date`.
export function startOfWeek(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export const formatDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  parseISODate(iso).toLocaleDateString(undefined, opts);

export const formatNumber = (n, digits = 0) => Number(n).toLocaleString(undefined, { maximumFractionDigits: digits });

export const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Epley estimate of a one-rep max.
export function estimate1RM(weight, reps) {
  if (!(weight > 0) || !(reps > 0)) return 0;
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

export const setVolume = (s) => (Number(s.reps) || 0) * (Number(s.weight) || 0);
export const logVolume = (log) => log.exercises.reduce((t, e) => t + e.sets.reduce((a, s) => a + setVolume(s), 0), 0);
export const logSetCount = (log) => log.exercises.reduce((t, e) => t + e.sets.length, 0);

export function logsBetween(logs, from, to) {
  const a = toISODate(from);
  const b = toISODate(to);
  return logs.filter((l) => l.date >= a && l.date <= b);
}

// Consecutive weeks (ending this week or last) with at least one workout.
export function weekStreak(logs) {
  if (!logs.length) return 0;
  const weeks = new Set(logs.map((l) => toISODate(startOfWeek(parseISODate(l.date)))));
  let week = startOfWeek();
  if (!weeks.has(toISODate(week))) week = addDays(week, -7);
  let n = 0;
  while (weeks.has(toISODate(week))) {
    n++;
    week = addDays(week, -7);
  }
  return n;
}

export const isTimed = (item) => item.muscle === 'cardio' || /min|s$/.test(String(item.reps));

export const schemeText = (item) =>
  isTimed(item) ? `${item.sets > 1 ? `${item.sets} × ` : ''}${item.reps}` : `${item.sets} × ${item.reps}`;

export const emptyPlan = () => Object.fromEntries(WEEKDAYS.map((d) => [d, { title: 'Rest', items: [] }]));
