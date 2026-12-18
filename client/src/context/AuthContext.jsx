import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(tokenStore.get()));

  // On load, turn a saved token back into the logged-in user.
  useEffect(() => {
    if (!tokenStore.get()) return;
    api.me()
      .then(({ user }) => setUser(user))
      .catch((err) => { if (err.status === 401) tokenStore.set(null); })
      .finally(() => setChecking(false));
  }, []);

  const finish = useCallback(({ token, user }) => {
    tokenStore.set(token);
    setUser(user);
    return user;
  }, []);

  const value = useMemo(() => ({
    user,
    checking,
    login: (email, password) => api.login({ email, password }).then(finish),
    register: (name, email, password) => api.register({ name, email, password }).then(finish),
    logout: () => {
      tokenStore.set(null);
      setUser(null);
    },
    setProfile: (profile) => setUser((u) => (u ? { ...u, profile } : u)),
  }), [user, checking, finish]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
