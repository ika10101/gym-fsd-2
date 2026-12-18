import { useCallback, useState } from 'react';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { DAY_NAMES, WEEKDAYS, capitalize, emptyPlan, weekdayKey } from '../lib/utils.js';
import AddExerciseDialog from '../components/AddExerciseDialog.jsx';

// Text and number inputs keep their own value while typing and save when you leave them.
function CommitInput({ value, onCommit, ...props }) {
  const [draft, setDraft] = useState(null);
  return (
    <input
      {...props}
      value={draft ?? value}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== null && draft !== String(value)) onCommit(draft);
        setDraft(null);
      }}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  );
}

function Generator({ hasPlan, collapsed }) {
  const { savePlan } = useData();
  const toast = useToast();
  const [answers, setAnswers] = useState({ goal: 'muscle', daysPerWeek: '3', level: 'beginner', equipment: 'gym' });
  const [busy, setBusy] = useState(false);
  const field = (k) => ({ name: k, value: answers[k], onChange: (e) => setAnswers((a) => ({ ...a, [k]: e.target.value })) });

  async function submit(e) {
    e.preventDefault();
    if (hasPlan && !confirm('Replace your current weekly plan with a new one?')) return;
    setBusy(true);
    try {
      const { plan, summary } = await api.generatePlan({ ...answers, daysPerWeek: Number(answers.daysPerWeek) });
      await savePlan(plan, summary);
      e.target.closest('details').open = false;
      toast(`New ${summary.split} plan ready`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="card generator" open={!collapsed}>
      <summary><h2>Make me a plan</h2><span className="muted">Pick a few options and get a full week of workouts.</span></summary>
      <form className="form-grid" onSubmit={submit}>
        <label>Goal
          <select {...field('goal')}>
            <option value="muscle">Build muscle</option>
            <option value="strength">Build strength</option>
            <option value="fat_loss">Lose fat</option>
            <option value="general">General fitness</option>
          </select>
        </label>
        <label>Days per week
          <select {...field('daysPerWeek')}>{[2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}</select>
        </label>
        <label>Experience
          <select {...field('level')}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>
        <label>Equipment
          <select {...field('equipment')}>
            <option value="gym">Full gym</option>
            <option value="home">Dumbbells / kettlebells at home</option>
            <option value="bodyweight">Bodyweight only</option>
          </select>
        </label>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Generating…' : 'Generate plan'}</button>
        </div>
      </form>
    </details>
  );
}

export default function Planner() {
  const { plan, summary, savePlan } = useData();
  const toast = useToast();
  const [dialog, setDialog] = useState({ open: false, day: null });
  const closeDialog = useCallback(() => setDialog({ open: false, day: null }), []);
  const today = weekdayKey();
  const hasPlan = WEEKDAYS.some((d) => plan[d].items.length);

  const updateDay = (day, change) => savePlan({ ...plan, [day]: change(plan[day]) }).catch(() => {});
  const updateItem = (day, i, patch) =>
    updateDay(day, (d) => ({ ...d, items: d.items.map((it, n) => (n === i ? { ...it, ...patch } : it)) }));
  const moveItem = (day, i, dir) => updateDay(day, (d) => {
    const items = [...d.items];
    [items[i], items[i + dir]] = [items[i + dir], items[i]];
    return { ...d, items };
  });

  return (
    <>
      <div className="page-head">
        <h1>Planner</h1>
        {hasPlan && (
          <button className="btn" type="button" onClick={() => {
            if (!confirm('Clear the whole week?')) return;
            savePlan(emptyPlan(), null).then(() => toast('Plan cleared')).catch(() => {});
          }}>Clear week</button>
        )}
      </div>

      <Generator hasPlan={hasPlan} collapsed={Boolean(summary)} />
      {summary && (
        <div className="plan-summary">
          <strong>Current plan: {summary.split} · {summary.goal} · {capitalize(summary.level)}</strong>
          <ul>{summary.tips.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      )}

      <div className="week-grid">
        {WEEKDAYS.map((d) => {
          const day = plan[d];
          return (
            <article key={d} className={`day-card${d === today ? ' today' : ''}`}>
              <header>
                <span className="day-name">{DAY_NAMES[d]}{d === today ? ' · Today' : ''}</span>
                {day.items.length > 0 && (
                  <button className="btn btn-ghost btn-sm" onClick={() => {
                    if (confirm(`Clear everything planned for ${DAY_NAMES[d]}?`)) updateDay(d, () => ({ title: 'Rest', items: [] }));
                  }}>Clear</button>
                )}
              </header>
              <CommitInput
                className="day-title" value={day.title} maxLength={40} aria-label={`${DAY_NAMES[d]} session name`}
                onCommit={(v) => updateDay(d, (x) => ({ ...x, title: v.trim() || 'Rest' }))}
              />
              {day.items.length ? (
                <ul className="plan-items">
                  {day.items.map((it, i) => (
                    <li className="plan-item" key={`${it.exerciseId}-${i}`}>
                      <span className="name">{it.name}</span>
                      <span className="tag muscle">{it.muscle}</span>
                      <div className="controls">
                        <CommitInput
                          type="number" min="1" max="20" value={it.sets} data-field="sets" aria-label={`Sets for ${it.name}`}
                          onCommit={(v) => updateItem(d, i, { sets: Math.min(20, Math.max(1, Math.round(Number(v)) || 1)) })}
                        />
                        <span className="x">×</span>
                        <CommitInput
                          type="text" maxLength={12} value={it.reps} data-field="reps" aria-label={`Reps for ${it.name}`}
                          onCommit={(v) => updateItem(d, i, { reps: v.trim() || '10' })}
                        />
                        <span className="spacer" />
                        <button className="btn btn-ghost btn-sm" aria-label="Move up" disabled={i === 0} onClick={() => moveItem(d, i, -1)}>↑</button>
                        <button className="btn btn-ghost btn-sm" aria-label="Move down" disabled={i === day.items.length - 1} onClick={() => moveItem(d, i, 1)}>↓</button>
                        <button className="btn btn-ghost btn-sm btn-danger" aria-label={`Remove ${it.name}`}
                          onClick={() => updateDay(d, (x) => ({ ...x, items: x.items.filter((_, n) => n !== i) }))}>✕</button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="rest-day">Rest day. Add an exercise to train.</p>}
              <button className="btn btn-sm" onClick={() => setDialog({ open: true, day: d })}>+ Add exercise</button>
            </article>
          );
        })}
      </div>
      <AddExerciseDialog open={dialog.open} day={dialog.day} onClose={closeDialog} />
    </>
  );
}
