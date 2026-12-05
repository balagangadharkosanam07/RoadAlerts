import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, refreshSession, setAccessToken, setOnUnauthorized } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({ in_app_alerts: true, nearby_radius_km: 10 });
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setOnUnauthorized(clearSession);
  }, [clearSession]);

  // Attempt silent refresh on initial load using HTTP-only cookie (single-flight safe in StrictMode)
  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const data = await refreshSession();
        if (!active) return;
        setAccessToken(data.accessToken);
        setUser(data.user);
        try {
          const me = await api.get('/auth/me');
          if (active && me.data?.settings) {
            setSettings(me.data.settings);
          }
        } catch {
          // Non-fatal: keep restored session even if optional settings fetch fails
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (email, password, isAdmin = false) => {
    const endpoint = isAdmin ? '/auth/admin/login' : '/auth/login';
    const res = await api.post(endpoint, { email, password });
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const registerCitizen = useCallback(async (payload) => {
    const res = await api.post('/auth/register/citizen', payload);
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const registerOfficial = useCallback(async (payload) => {
    const res = await api.post('/auth/register/official', payload);
    return res.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const refreshProfile = useCallback(async () => {
    const res = await api.get('/auth/me');
    setUser(res.data.user);
    if (res.data.settings) setSettings(res.data.settings);
    return res.data;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        loading,
        isAuthenticated: Boolean(user),
        login,
        registerCitizen,
        registerOfficial,
        logout,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
