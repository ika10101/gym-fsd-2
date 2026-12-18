import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const LINKS = [
  ['/', 'Dashboard'],
  ['/planner', 'Planner'],
  ['/exercises', 'Exercises'],
  ['/log', 'Log workout'],
  ['/progress', 'Progress'],
  ['/nutrition', 'Nutrition'],
];

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32"><path d="M7 12v8M10 10v12M22 10v12M25 12v8M10 16h12" /></svg>
    </span>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
    const name = LINKS.find(([to]) => to === location.pathname)?.[1] ?? 'Dashboard';
    document.title = `${name} · The Fit Journal`;
  }, [location.pathname]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <NavLink className="brand" to="/" aria-label="The Fit Journal home">
          <BrandMark />
          The Fit Journal
        </NavLink>
        <button className="nav-toggle" aria-expanded={open} aria-controls="nav" aria-label="Open menu" onClick={() => setOpen((o) => !o)}>
          <span /><span /><span />
        </button>
        <nav id="nav" className={`nav${open ? ' open' : ''}`} aria-label="Main">
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>
          ))}
          {user && (
            <button type="button" className="nav-logout" onClick={logout} title={`Logged in as ${user.email}`}>
              Log out
            </button>
          )}
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <section className="view"><Outlet /></section>
      </main>
      <footer className="footer">
        <p>The Fit Journal · {user ? `Signed in as ${user.name}. Your data is saved to your account.` : 'Plan, train and track.'}</p>
      </footer>
    </>
  );
}
