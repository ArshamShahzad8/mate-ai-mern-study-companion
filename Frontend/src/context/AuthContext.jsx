import { createContext, useContext, useMemo, useState } from 'react';
import { api, clearAuth, getStoredAuth, saveAuth } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const stored = getStoredAuth();
  const [user, setUser] = useState(stored.user);
  const [accessToken, setAccessToken] = useState(stored.accessToken);
  const [refreshToken, setRefreshToken] = useState(stored.refreshToken);
  const [loading, setLoading] = useState(false);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await api.post('/auth/login', { email, password });
      saveAuth(data);
      setUser(data.user);
      setAccessToken(data.accessToken);
      setRefreshToken(data.refreshToken);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password) => {
    setLoading(true);
    try {
      return await api.post('/auth/register', { name, email, password });
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    const token = localStorage.getItem('refreshToken');
    try {
      if (token) await api.post('/auth/logout', { refreshToken: token });
    } catch {
      // Local logout still succeeds if the server session is already gone.
    } finally {
      clearAuth();
      setUser(null);
      setAccessToken(null);
      setRefreshToken(null);
    }
  };

  const updateStoredUser = (nextUser) => {
    const merged = { ...(user || {}), ...nextUser };
    localStorage.setItem('user', JSON.stringify(merged));
    setUser(merged);
  };

  const value = useMemo(() => ({
    user,
    accessToken,
    refreshToken,
    login,
    register,
    logout,
    updateStoredUser,
    isAuthenticated: Boolean(accessToken),
    loading
  }), [user, accessToken, refreshToken, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
