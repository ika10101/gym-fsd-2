import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { BrandMark } from '../components/Layout.jsx';

export default function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const { user, checking, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = `${isLogin ? 'Log in' : 'Create account'} · The Fit Journal`;
    setError('');
  }, [isLogin]);

  if (!checking && user) return <Navigate to={location.state?.from ?? '/'} replace />;

  const field = (k) => ({ name: k, value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-side">
        <span className="brand"><BrandMark />The Fit Journal</span>
        <h1>Plan your week.<br />Log every set.<br />Watch yourself get stronger.</h1>
        <ul>
          <li>A full weekly plan from four quick answers</li>
          <li>74 exercises with photo demos</li>
          <li>Progress charts, personal records and nutrition targets</li>
        </ul>
      </div>
      <form className="card auth-card" onSubmit={submit}>
        <h2>{isLogin ? 'Welcome back' : 'Create your account'}</h2>
        <p className="muted">{isLogin ? 'Log in to open your journal.' : 'Your plan and workouts are saved to your account, so they follow you to any device.'}</p>
        {!isLogin && <label>Name <input {...field('name')} autoComplete="name" required maxLength={60} /></label>}
        <label>Email <input {...field('email')} type="email" autoComplete="email" required /></label>
        <label>Password
          <input {...field('password')} type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} required minLength={isLogin ? undefined : 6} />
        </label>
        <p className="form-error" role="alert">{error}</p>
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
        </button>
        <p className="muted small auth-switch">
          {isLogin ? <>New here? <Link to="/register" state={location.state}>Create an account</Link></>
            : <>Already have an account? <Link to="/login" state={location.state}>Log in</Link></>}
        </p>
      </form>
    </div>
  );
}
