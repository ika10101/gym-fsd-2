import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { capitalize } from '../lib/utils.js';
import ExerciseDemo from '../components/ExerciseDemo.jsx';
import AddExerciseDialog from '../components/AddExerciseDialog.jsx';

export default function Exercises() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ q: '', muscle: '', equipment: '', level: '' });
  const [adding, setAdding] = useState(null);
  const closeDialog = useCallback(() => setAdding(null), []);

  const load = useCallback(() => {
    setError('');
    api.exercises().then(setData).catch((err) => setError(err.message));
  }, []);
  useEffect(load, [load]);

  const field = (k) => ({ name: k, value: filters[k], onChange: (e) => setFilters((f) => ({ ...f, [k]: e.target.value })) });
  const q = filters.q.trim().toLowerCase();
  const list = (data?.exercises ?? []).filter((x) =>
    (!filters.muscle || x.muscle === filters.muscle) &&
    (!filters.equipment || x.equipment === filters.equipment) &&
    (!filters.level || x.level === filters.level) &&
    (!q || x.name.toLowerCase().includes(q) || x.muscle.includes(q)));
  const options = (values = []) => values.map((v) => <option key={v} value={v}>{capitalize(v)}</option>);

  return (
    <>
      <div className="page-head"><h1>Exercises</h1></div>
      <form className="filters card" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="grow">Search <input type="search" placeholder="e.g. squat, press, curl" autoComplete="off" {...field('q')} /></label>
        <label>Muscle <select {...field('muscle')}><option value="">All</option>{options(data?.filters.muscles)}</select></label>
        <label>Equipment <select {...field('equipment')}><option value="">All</option>{options(data?.filters.equipment)}</select></label>
        <label>Level <select {...field('level')}><option value="">All</option>{options(data?.filters.levels)}</select></label>
      </form>

      {error ? (
        <div className="empty"><span>{error}</span><button className="btn" type="button" onClick={load}>Try again</button></div>
      ) : !data ? (
        <p className="loading">Loading exercises…</p>
      ) : (
        <>
          <p className="muted" aria-live="polite">{list.length} of {data.exercises.length} exercises</p>
          <div className="exercise-grid">
            {list.length ? list.map((x) => (
              <article className="ex-card" key={x.id}>
                <ExerciseDemo exercise={x} />
                <h3>{x.name}</h3>
                <div className="tags">
                  <span className="tag muscle">{x.muscle}</span>
                  <span className="tag">{x.equipment}</span>
                  <span className={`tag lvl-${x.level}`}>{x.level}</span>
                </div>
                <p>{x.instructions}</p>
                <div className="ex-actions">
                  <button className="btn btn-sm" type="button" onClick={() => setAdding(x.id)}>+ Add to plan</button>
                  <a className="btn btn-sm btn-video" href={x.videoUrl} target="_blank" rel="noopener noreferrer">▶ Watch video</a>
                </div>
              </article>
            )) : <div className="empty">No exercises match those filters.</div>}
          </div>
        </>
      )}
      <AddExerciseDialog open={Boolean(adding)} exerciseId={adding} onClose={closeDialog} />
    </>
  );
}
