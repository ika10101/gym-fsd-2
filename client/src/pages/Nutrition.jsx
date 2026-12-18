import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { api } from '../lib/api.js';
import { formatNumber } from '../lib/utils.js';

const COLORS = { p: '#af8eb1', c: '#b7d0cc', f: '#e3c98f' };

function Result({ r }) {
  const kcal = { p: r.macros.proteinG * 4, c: r.macros.carbsG * 4, f: r.macros.fatG * 9 };
  const total = kcal.p + kcal.c + kcal.f || 1;
  const pct = (v) => `${((v / total) * 100).toFixed(1)}%`;
  return (
    <>
      <div className="result-grid">
        <div className="result big"><div className="stat-label">Daily calories · {r.goal}</div>
          <div className="stat-value">{formatNumber(r.targetCalories)}<small>kcal</small></div></div>
        <div className="result"><div className="stat-label">Maintenance</div><div className="stat-value">{formatNumber(r.tdee)}<small>kcal</small></div></div>
        <div className="result"><div className="stat-label">BMR</div><div className="stat-value">{formatNumber(r.bmr)}<small>kcal</small></div></div>
        <div className="result"><div className="stat-label">BMI</div><div className="stat-value">{r.bmi}</div>
          <div className="muted small">{r.bmiCategory}<br />Healthy range for your height: {r.healthyWeightRangeKg[0]}–{r.healthyWeightRangeKg[1]} kg</div></div>
        <div className="result"><div className="stat-label">Water</div><div className="stat-value">{r.waterLitres}<small>L / day</small></div></div>
      </div>
      <h3>Macros</h3>
      <div className="macro-bar" aria-hidden="true">
        {['p', 'c', 'f'].map((k) => <span key={k} style={{ width: pct(kcal[k]), background: COLORS[k] }} />)}
      </div>
      <div className="legend">
        <span><i style={{ background: COLORS.p }} />Protein <strong>{r.macros.proteinG} g</strong></span>
        <span><i style={{ background: COLORS.c }} />Carbs <strong>{r.macros.carbsG} g</strong></span>
        <span><i style={{ background: COLORS.f }} />Fat <strong>{r.macros.fatG} g</strong></span>
      </div>
    </>
  );
}

export default function Nutrition() {
  const { user, setProfile } = useAuth();
  const { bodyweight } = useData();
  const formRef = useRef(null);
  const [details, setDetails] = useState(() => ({
    weightKg: '', heightCm: '', age: '', sex: 'male', activity: 'moderate', goal: 'maintain',
    ...(bodyweight.at(-1) && { weightKg: bodyweight.at(-1).kg }),
    ...Object.fromEntries(Object.entries(user.profile ?? {}).filter(([, v]) => v != null && v !== '')),
  }));
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function calculate() {
    setError('');
    setBusy(true);
    const body = { ...details, weightKg: Number(details.weightKg), heightCm: Number(details.heightCm), age: Number(details.age) };
    try {
      setResult(await api.nutrition(body));
      setProfile(body);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Show saved results straight away.
  useEffect(() => {
    if (user.profile?.age && formRef.current?.checkValidity()) calculate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const field = (k) => ({ name: k, value: details[k], onChange: (e) => setDetails((d) => ({ ...d, [k]: e.target.value })) });

  return (
    <>
      <div className="page-head"><h1>Nutrition</h1></div>
      <div className="grid-2">
        <form className="card" ref={formRef} onSubmit={(e) => { e.preventDefault(); calculate(); }}>
          <h2>Your details</h2>
          <div className="form-grid two">
            <label>Weight (kg) <input type="number" step="0.1" min="25" max="350" required {...field('weightKg')} /></label>
            <label>Height (cm) <input type="number" min="100" max="250" required {...field('heightCm')} /></label>
            <label>Age <input type="number" min="13" max="100" required {...field('age')} /></label>
            <label>Sex
              <select {...field('sex')}><option value="male">Male</option><option value="female">Female</option></select>
            </label>
            <label className="span-2">Activity
              <select {...field('activity')}>
                <option value="sedentary">Little or no exercise</option>
                <option value="light">1–3 workouts a week</option>
                <option value="moderate">3–5 workouts a week</option>
                <option value="active">6–7 workouts a week</option>
                <option value="athlete">Hard training twice a day</option>
              </select>
            </label>
            <label className="span-2">Goal
              <select {...field('goal')}>
                <option value="lose">Lose fat</option>
                <option value="maintain">Maintain</option>
                <option value="gain">Build muscle</option>
              </select>
            </label>
          </div>
          <p className="form-error" role="alert">{error}</p>
          <div className="form-actions"><button className="btn btn-primary" type="submit" disabled={busy}>Calculate</button></div>
        </form>
        <article className="card">
          <h2>Your targets</h2>
          {result ? <Result r={result} /> : <p className="muted">Fill in your details to see daily calories, macros and BMI.</p>}
        </article>
      </div>
      <p className="muted small">Estimates only, based on the Mifflin–St Jeor equation. Not medical advice.</p>
    </>
  );
}
