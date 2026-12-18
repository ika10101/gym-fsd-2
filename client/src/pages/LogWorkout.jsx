import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { estimate1RM, formatDate, formatNumber, isTimed, logSetCount, logVolume, toISODate, weekdayKey } from '../lib/utils.js';

let nextKey = 1;
const blankExercise = (name = '', sets = [{ reps: '', weight: '' }]) => ({ key: nextKey++, name, sets });
const blankForm = () => ({ date: toISODate(), title: '', duration: '', notes: '', exercises: [blankExercise()] });

function History() {
  const { workouts, deleteWorkout } = useData();
  const toast = useToast();
  const logs = [...workouts].reverse();
  if (!logs.length) return <div className="empty">Your logged workouts will appear here.</div>;

  return (
    <div className="history">
      {logs.map((l) => (
        <details className="history-item" key={l.id}>
          <summary>
            <div>
              <strong>{l.title || 'Workout'}</strong>
              <div className="session-meta">
                {formatDate(l.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                {l.duration ? ` · ${l.duration} min` : ''} · {logSetCount(l)} sets
              </div>
            </div>
            <span className="badge">{formatNumber(logVolume(l))} kg</span>
          </summary>
          <div className="history-body">
            <table>
              <thead><tr><th>Exercise</th><th>Sets</th><th>Best set</th></tr></thead>
              <tbody>
                {l.exercises.map((e, i) => {
                  const best = e.sets.reduce((b, s) => (estimate1RM(s.weight, s.reps) > estimate1RM(b.weight, b.reps) ? s : b), e.sets[0]);
                  return (
                    <tr key={i}>
                      <td>{e.name}</td>
                      <td>{e.sets.map((s) => `${s.reps}${s.weight ? `×${s.weight}kg` : ''}`).join(', ')}</td>
                      <td>{best?.weight ? `${best.weight} kg × ${best.reps}` : '–'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {l.notes && <p className="muted">{l.notes}</p>}
            <div className="form-actions">
              <button className="btn btn-sm btn-danger" type="button" onClick={async () => {
                if (!confirm('Delete this workout? This cannot be undone.')) return;
                try {
                  await deleteWorkout(l.id);
                  toast('Workout deleted');
                } catch (err) {
                  toast(err.message, 'error');
                }
              }}>Delete workout</button>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}

export default function LogWorkout() {
  const { plan, workouts, addWorkout } = useData();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState(blankForm);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [names, setNames] = useState([]);
  const lastNameInput = useRef(null);

  function loadToday() {
    const day = plan[weekdayKey()];
    if (!day.items.length) {
      toast('Nothing planned for today', 'error');
      return;
    }
    setForm((f) => ({
      ...f,
      date: toISODate(),
      title: day.title,
      exercises: day.items.map((item) => {
        const reps = parseInt(item.reps, 10);
        return blankExercise(item.name, Array.from({ length: Math.max(1, Number(item.sets) || 1) }, () => ({
          reps: isTimed(item) || !reps ? '' : reps, weight: '',
        })));
      }),
    }));
    toast(`Loaded ${day.title}`);
  }

  // "Start this workout" on the dashboard opens this page with today's plan loaded.
  useEffect(() => {
    if (!location.state?.loadToday) return;
    loadToday();
    navigate('.', { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const loggedNames = useMemo(() => workouts.flatMap((l) => l.exercises.map((e) => e.name)), [workouts]);
  useEffect(() => {
    api.exercises()
      .then(({ exercises }) => setNames([...new Set([...exercises.map((x) => x.name), ...loggedNames])].sort()))
      .catch(() => { /* autocomplete is optional */ });
  }, [loggedNames]);

  const setExercises = (change) => setForm((f) => ({ ...f, exercises: change(f.exercises) }));
  const updateExercise = (key, change) => setExercises((list) => list.map((e) => (e.key === key ? change(e) : e)));
  const updateSet = (key, i, k, v) => updateExercise(key, (e) => ({ ...e, sets: e.sets.map((s, n) => (n === i ? { ...s, [k]: v } : s)) }));

  async function submit(e) {
    e.preventDefault();
    const exercises = form.exercises
      .map((x) => ({
        name: x.name.trim(),
        sets: x.sets.map((s) => ({ reps: Number(s.reps) || 0, weight: Number(s.weight) || 0 })).filter((s) => s.reps > 0),
      }))
      .filter((x) => x.name && x.sets.length);
    if (!form.date) return setError('Choose the date of the workout.');
    if (form.date > toISODate()) return setError('The date cannot be in the future.');
    if (!exercises.length) return setError('Add at least one exercise with a name and a set with reps.');

    setError('');
    setBusy(true);
    try {
      await addWorkout({
        date: form.date,
        title: form.title.trim() || 'Workout',
        duration: Number(form.duration) || null,
        notes: form.notes.trim(),
        exercises,
      });
      toast('Workout saved');
      setForm(blankForm());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const field = (k) => ({ name: k, value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });

  return (
    <>
      <div className="page-head"><h1>Log workout</h1></div>
      <form className="card" noValidate onSubmit={submit}>
        <div className="form-grid">
          <label>Date <input type="date" required max={toISODate()} {...field('date')} /></label>
          <label className="grow">Session name <input type="text" placeholder="e.g. Push day" maxLength={60} {...field('title')} /></label>
          <label>Duration (min) <input type="number" min="0" max="600" inputMode="numeric" placeholder="60" {...field('duration')} /></label>
        </div>

        <div className="log-exercises">
          {form.exercises.map((x, xi) => (
            <div className="log-ex" key={x.key}>
              <div className="log-ex-head">
                <input
                  type="text" list="exercise-names" placeholder="Exercise name" maxLength={60} aria-label="Exercise name"
                  value={x.name} ref={xi === form.exercises.length - 1 ? lastNameInput : undefined}
                  onChange={(e) => updateExercise(x.key, (ex) => ({ ...ex, name: e.target.value }))}
                />
                <button type="button" className="btn btn-ghost btn-sm btn-danger" aria-label="Remove exercise"
                  onClick={() => setExercises((list) => (list.length > 1 ? list.filter((e) => e.key !== x.key) : [blankExercise()]))}>
                  Remove
                </button>
              </div>
              <div className="sets">
                <div className="set-row set-head"><span className="n">Set</span><span>Reps</span><span>Weight (kg)</span><span /></div>
                {x.sets.map((s, i) => (
                  <div className="set-row" key={i}>
                    <span className="n">{i + 1}</span>
                    <input type="number" min="0" max="1000" inputMode="numeric" placeholder="reps" aria-label={`Reps, set ${i + 1}`}
                      value={s.reps} onChange={(e) => updateSet(x.key, i, 'reps', e.target.value)} />
                    <input type="number" min="0" max="1000" step="0.5" inputMode="decimal" placeholder="kg" aria-label={`Weight in kg, set ${i + 1}`}
                      value={s.weight} onChange={(e) => updateSet(x.key, i, 'weight', e.target.value)} />
                    <button type="button" className="btn btn-ghost btn-sm" aria-label={`Remove set ${i + 1}`} disabled={x.sets.length === 1}
                      onClick={() => updateExercise(x.key, (ex) => ({ ...ex, sets: ex.sets.filter((_, n) => n !== i) }))}>✕</button>
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-sm"
                onClick={() => updateExercise(x.key, (ex) => ({ ...ex, sets: [...ex.sets, { ...ex.sets.at(-1) }] }))}>
                + Add set
              </button>
            </div>
          ))}
        </div>

        <div className="btn-row">
          <button className="btn" type="button" onClick={() => {
            setExercises((list) => [...list, blankExercise()]);
            setTimeout(() => lastNameInput.current?.focus());
          }}>+ Add exercise</button>
          <button className="btn" type="button" onClick={loadToday}>Load today's plan</button>
        </div>
        <label>Notes <textarea rows="2" maxLength={500} placeholder="How did it feel?" {...field('notes')} /></label>
        <p className="form-error" role="alert">{error}</p>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save workout'}</button>
        </div>
      </form>
      <datalist id="exercise-names">{names.map((n) => <option key={n} value={n} />)}</datalist>

      <h2 className="section-title">History</h2>
      <History />
    </>
  );
}
