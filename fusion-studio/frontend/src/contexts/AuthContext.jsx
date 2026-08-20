import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { tokenStore, setAuthFailureHandler } from '@/services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');

  const applySession = useCallback((data) => {
    if (data.accessToken) tokenStore.set(data.accessToken);
    setUser(data.user);
    setStatus('authed');
  }, []);

  const clearSession = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus('guest');
  }, []);

  useEffect(() => {
    setAuthFailureHandler(() => clearSession());
  }, [clearSession]);

  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      const token = tokenStore.get();
      try {
        if (token) {
          const { data } = await api.get('/auth/me');
          if (!cancelled) { setUser(data.user); setStatus('authed'); }
          return;
        }
        const { data } = await api.post('/auth/refresh');
        if (!cancelled) applySession(data);
      } catch (_) {
        if (!cancelled) clearSession();
      }
    };
    restore();
    return () => { cancelled = true; };
  }, [applySession, clearSession]);

  const login = useCallback(async ({ email, password, rememberMe }) => {
    const { data } = await api.post('/auth/login', { email, password, rememberMe });
    applySession(data);
    return data.user;
  }, [applySession]);

  const signup = useCallback(async ({ name, email, password }) => {
    const { data } = await api.post('/auth/signup', { name, email, password });
    applySession(data);
    return data.user;
  }, [applySession]);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch (_) { /* drop local anyway */ }
    clearSession();
  }, [clearSession]);

  const patchUser = useCallback((partial) => {
    setUser((prev) => (prev ? { ...prev, ...partial } : prev));
  }, []);

  const value = {
    user, status,
    isAuthenticated: status === 'authed',
    isLoading: status === 'loading',
    login, signup, logout, patchUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
