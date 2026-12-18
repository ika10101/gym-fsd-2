import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { useData } from './context/DataContext.jsx';
import Layout from './components/Layout.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Planner from './pages/Planner.jsx';
import Exercises from './pages/Exercises.jsx';
import LogWorkout from './pages/LogWorkout.jsx';
import Progress from './pages/Progress.jsx';
import Nutrition from './pages/Nutrition.jsx';

// Pages that need an account wait for the user's data before showing.
function Protected({ children }) {
  const { user, checking } = useAuth();
  const { status, error, reload } = useData();
  const location = useLocation();
  if (checking) return <p className="loading">Loading…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (status === 'error') {
    return (
      <div className="empty">
        <span>{error}</span>
        <button className="btn" type="button" onClick={reload}>Try again</button>
      </div>
    );
  }
  if (status !== 'ready') return <p className="loading">Loading your journal…</p>;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<Layout />}>
        <Route index element={<Protected><Dashboard /></Protected>} />
        <Route path="planner" element={<Protected><Planner /></Protected>} />
        <Route path="exercises" element={<Protected><Exercises /></Protected>} />
        <Route path="log" element={<Protected><LogWorkout /></Protected>} />
        <Route path="progress" element={<Protected><Progress /></Protected>} />
        <Route path="nutrition" element={<Protected><Nutrition /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
