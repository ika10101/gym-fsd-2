// The logged-in user's plan, workouts and body weight, loaded from MongoDB through the API.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { emptyPlan } from '../lib/utils.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [state, setState] = useState({ plan: emptyPlan(), summary: null, workouts: [], bodyweight: [] });
  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const [p, w, b] = await Promise.all([api.getPlan(), api.workouts(), api.bodyweight()]);
      setState({ plan: p.plan, summary: p.summary, workouts: w.workouts, bodyweight: b.entries });
      setStatus('ready');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    if (user?.id) load();
    else {
      setState({ plan: emptyPlan(), summary: null, workouts: [], bodyweight: [] });
      setStatus('idle');
    }
  }, [user?.id, load]);

  // Plan edits show at once and are saved in the background.
  const savePlan = useCallback(async (plan, summary) => {
    let next;
    setState((s) => {
      next = { plan, summary: summary === undefined ? s.summary : summary };
      return { ...s, ...next };
    });
    try {
      await api.savePlan(next.plan, next.summary);
    } catch (err) {
      toast(`Plan not saved: ${err.message}`, 'error');
      load();
      throw err;
    }
  }, [toast, load]);

  const value = useMemo(() => ({
    ...state,
    status,
    error,
    reload: load,
    savePlan,
    async addWorkout(body) {
      const { workout } = await api.addWorkout(body);
      setState((s) => ({ ...s, workouts: [...s.workouts, workout].sort((a, b) => a.date.localeCompare(b.date)) }));
      return workout;
    },
    async deleteWorkout(id) {
      await api.deleteWorkout(id);
      setState((s) => ({ ...s, workouts: s.workouts.filter((w) => w.id !== id) }));
    },
    async setBodyweight(date, kg) {
      const { entry } = await api.setBodyweight(date, kg);
      setState((s) => ({
        ...s,
        bodyweight: [...s.bodyweight.filter((b) => b.date !== date), entry].sort((a, b) => a.date.localeCompare(b.date)),
      }));
    },
    async deleteBodyweight(date) {
      await api.deleteBodyweight(date);
      setState((s) => ({ ...s, bodyweight: s.bodyweight.filter((b) => b.date !== date) }));
    },
  }), [state, status, error, load, savePlan]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);
