// Dialog for adding an exercise to a day of the plan (used by Planner and Exercises).
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { DAY_NAMES, WEEKDAYS, weekdayKey } from '../lib/utils.js';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const defaultsFor = (x) => {
  const cardio = x?.type === 'cardio';
  return { sets: cardio ? 1 : 3, reps: cardio ? '10 min' : x?.id === 'plank' ? '45 s' : '10', rest: cardio ? 0 : 90 };
};

export default function AddExerciseDialog({ open, day, exerciseId, onClose }) {
  const ref = useRef(null);
  const { plan, savePlan } = useData();
  const toast = useToast();
  const [library, setLibrary] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ day: 'mon', ...defaultsFor() });
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = ref.current;
    if (!open) {
      if (dialog.open) dialog.close();
      return;
    }
    let cancelled = false;
    api.exercises().then(({ exercises }) => {
      if (cancelled) return;
      const pick = exercises.find((x) => x.id === exerciseId) ?? null;
      setLibrary(exercises);
      setSelected(pick);
      setSearch(pick?.name ?? '');
      setForm({ day: day || weekdayKey(), ...defaultsFor(pick) });
      setError('');
      if (!dialog.open) dialog.showModal();
    }).catch((err) => {
      toast(err.message, 'error');
      onClose();
    });
    return () => { cancelled = true; };
  }, [open, day, exerciseId, onClose, toast]);

  const q = search.trim().toLowerCase();
  const matches = library.filter((x) => !q || x.name.toLowerCase().includes(q) || x.muscle.includes(q) || x.id === selected?.id);

  function choose(x) {
    setSelected(x);
    setForm((f) => ({ ...f, ...defaultsFor(x) }));
    setError('');
  }

  async function submit(e) {
    e.preventDefault();
    if (!selected) {
      setError('Pick an exercise from the list.');
      return;
    }
    const d = plan[form.day];
    const next = {
      ...plan,
      [form.day]: {
        title: d.title === 'Rest' ? 'Workout' : d.title,
        items: [...d.items, {
          exerciseId: selected.id,
          name: selected.name,
          muscle: selected.muscle,
          sets: Math.min(20, Math.max(1, Math.round(Number(form.sets)) || 3)),
          reps: String(form.reps).trim() || '10',
          rest: Math.min(600, Math.max(0, Number(form.rest) || 0)),
        }],
      },
    };
    onClose();
    try {
      await savePlan(next);
      toast(`${selected.name} added to ${DAY_NAMES[form.day]}`);
    } catch { /* savePlan shows the error */ }
  }

  const field = (k) => ({ value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });

  return (
    <dialog ref={ref} aria-labelledby="add-dialog-title" onClose={onClose}>
      <form onSubmit={submit}>
        <h2 id="add-dialog-title">Add exercise to plan</h2>
        <label>Find exercise
          <input
            type="search" placeholder="Search…" autoComplete="off" value={search} autoFocus={!exerciseId}
            onChange={(e) => {
              setSearch(e.target.value);
              if (selected && e.target.value !== selected.name) setSelected(null);
            }}
          />
        </label>
        <ul className="pick-list" role="listbox" aria-label="Exercises">
          {matches.length ? matches.map((x) => (
            <li key={x.id} role="option" aria-selected={x.id === selected?.id} tabIndex={-1} onClick={() => choose(x)}>
              <span>{x.name}</span><span className="muted">{x.muscle} · {x.equipment}</span>
            </li>
          )) : <li className="muted">No matches</li>}
        </ul>
        <div className="form-grid">
          <label>Day
            <select {...field('day')}>
              {WEEKDAYS.map((d) => <option key={d} value={d}>{DAY_NAMES[d]}</option>)}
            </select>
          </label>
          <label>Sets <input type="number" min="1" max="20" {...field('sets')} /></label>
          <label>Reps <input type="text" maxLength={12} {...field('reps')} /></label>
          <label>Rest (s) <input type="number" min="0" max="600" {...field('rest')} /></label>
        </div>
        <p className="form-error" role="alert">{error}</p>
        <div className="form-actions">
          <button className="btn" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit" autoFocus={Boolean(exerciseId)}>Add to plan</button>
        </div>
      </form>
    </dialog>
  );
}
