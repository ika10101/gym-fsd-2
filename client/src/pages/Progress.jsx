import { useMemo, useState } from 'react';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Chart from '../components/Chart.jsx';
import { addDays, estimate1RM, formatDate, formatNumber, logVolume, logsBetween, startOfWeek, toISODate } from '../lib/utils.js';

const short = { day: 'numeric', month: 'short' };

export default function Progress() {
  const { workouts, bodyweight, setBodyweight, deleteBodyweight } = useData();
  const toast = useToast();
  const [bw, setBw] = useState({ date: toISODate(), kg: '' });

  // Exercises with weighted sets, most-logged first.
  const lifts = useMemo(() => {
    const counts = new Map();
    for (const l of workouts) {
      for (const e of l.exercises) if (e.sets.some((s) => s.weight > 0)) counts.set(e.name, (counts.get(e.name) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  }, [workouts]);
  const [chosen, setChosen] = useState('');
  const lift = lifts.includes(chosen) ? chosen : lifts[0] ?? '';

  const strength = useMemo(() => workouts.flatMap((l) => {
    const e = l.exercises.find((x) => x.name === lift);
    const best = e ? Math.max(0, ...e.sets.map((s) => estimate1RM(s.weight, s.reps))) : 0;
    return best > 0 ? [{ label: formatDate(l.date, short), value: Math.round(best * 10) / 10 }] : [];
  }), [workouts, lift]);

  const volume = useMemo(() => {
    const start = startOfWeek();
    return Array.from({ length: 8 }, (_, i) => addDays(start, -7 * (7 - i))).map((w) => ({
      label: w.toLocaleDateString(undefined, short),
      value: logsBetween(workouts, w, addDays(w, 6)).reduce((t, l) => t + logVolume(l), 0),
    }));
  }, [workouts]);

  const weightPoints = useMemo(() => bodyweight.slice(-30).map((b) => ({ label: formatDate(b.date, short), value: b.kg })), [bodyweight]);

  const prs = useMemo(() => {
    const map = new Map();
    for (const l of workouts) {
      for (const e of l.exercises) {
        for (const s of e.sets) {
          if (!(s.weight > 0)) continue;
          const cur = map.get(e.name) || { weight: 0, e1rm: 0, date: l.date };
          if (s.weight > cur.weight) Object.assign(cur, { weight: s.weight, reps: s.reps, date: l.date });
          cur.e1rm = Math.max(cur.e1rm, estimate1RM(s.weight, s.reps));
          map.set(e.name, cur);
        }
      }
    }
    return [...map.entries()].sort((a, b) => b[1].e1rm - a[1].e1rm);
  }, [workouts]);

  async function addWeight(e) {
    e.preventDefault();
    const kg = Number(bw.kg);
    if (!bw.date || !(kg >= 25 && kg <= 350)) {
      toast('Enter a date and a weight between 25 and 350 kg', 'error');
      return;
    }
    try {
      await setBodyweight(bw.date, Math.round(kg * 10) / 10);
      setBw((b) => ({ ...b, kg: '' }));
      toast('Weight saved');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <>
      <div className="page-head"><h1>Progress</h1></div>
      <div className="grid-2">
        <article className="card">
          <div className="card-head">
            <h2>Strength</h2>
            <select id="progress-exercise" aria-label="Exercise" value={lift} onChange={(e) => setChosen(e.target.value)}>
              {lifts.length ? lifts.map((n) => <option key={n}>{n}</option>) : <option value="">No lifts yet</option>}
            </select>
          </div>
          <p className="muted small">Estimated one-rep max per session (Epley formula).</p>
          <Chart points={strength} label="Strength progress chart" empty="Log weighted sets to see strength progress" />
        </article>
        <article className="card">
          <div className="card-head"><h2>Weekly volume</h2></div>
          <p className="muted small">Total kilograms lifted (sets × reps × weight), last 8 weeks.</p>
          <Chart type="bar" points={volume} label="Weekly volume chart" empty="Log workouts to see weekly volume" />
        </article>
      </div>

      <div className="grid-2">
        <article className="card">
          <div className="card-head"><h2>Body weight</h2></div>
          <form className="inline-form" onSubmit={addWeight}>
            <input type="date" required aria-label="Date" max={toISODate()} value={bw.date} onChange={(e) => setBw((b) => ({ ...b, date: e.target.value }))} />
            <input type="number" step="0.1" min="25" max="350" placeholder="kg" required aria-label="Weight in kg"
              value={bw.kg} onChange={(e) => setBw((b) => ({ ...b, kg: e.target.value }))} />
            <button className="btn btn-primary" type="submit">Add</button>
          </form>
          <Chart points={weightPoints} label="Body weight chart" empty="Add your weight to start tracking" />
          <ul className="mini-list">
            {[...bodyweight].reverse().slice(0, 10).map((b) => (
              <li key={b.date}>
                <span>{formatDate(b.date)}</span>
                <span>
                  <strong>{formatNumber(b.kg, 1)} kg</strong>
                  <button className="btn btn-ghost btn-sm" aria-label={`Delete entry for ${b.date}`}
                    onClick={() => deleteBodyweight(b.date).catch((err) => toast(err.message, 'error'))}>✕</button>
                </span>
              </li>
            ))}
          </ul>
        </article>
        <article className="card">
          <div className="card-head"><h2>Personal records</h2></div>
          {prs.length ? (
            <table className="pr-table">
              <thead><tr><th>Exercise</th><th className="num">Heaviest</th><th className="num">Est. 1RM</th><th className="num">Date</th></tr></thead>
              <tbody>
                {prs.map(([n, p]) => (
                  <tr key={n}>
                    <td>{n}</td>
                    <td className="num">{formatNumber(p.weight, 1)} kg × {p.reps}</td>
                    <td className="num">{formatNumber(p.e1rm, 1)} kg</td>
                    <td className="num">{formatDate(p.date, short)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="empty">Your personal records will show up after you log weighted sets.</div>}
        </article>
      </div>
    </>
  );
}
