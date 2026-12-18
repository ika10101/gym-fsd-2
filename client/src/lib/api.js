// Calls to the Express API. The login token is sent with every request.
const TOKEN_KEY = 'fitjournal:token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY)),
};

async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new Error('Could not reach the server. Check your connection.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

let exerciseCache;

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),

  exercises() {
    exerciseCache ??= request('/exercises').catch((err) => {
      exerciseCache = undefined;
      throw err;
    });
    return exerciseCache;
  },

  generatePlan: (body) => request('/plan/generate', { method: 'POST', body }),
  getPlan: () => request('/plan'),
  savePlan: (plan, summary) => request('/plan', { method: 'PUT', body: { plan, summary } }),

  workouts: () => request('/workouts'),
  addWorkout: (body) => request('/workouts', { method: 'POST', body }),
  deleteWorkout: (id) => request(`/workouts/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  bodyweight: () => request('/bodyweight'),
  setBodyweight: (date, kg) => request(`/bodyweight/${date}`, { method: 'PUT', body: { kg } }),
  deleteBodyweight: (date) => request(`/bodyweight/${date}`, { method: 'DELETE' }),

  nutrition: (body) => request('/nutrition', { method: 'POST', body }),
};
