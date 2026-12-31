import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('lostlink_token'));
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((newToken, newUser) => {
    localStorage.setItem('lostlink_token', newToken);
    setToken(newToken);
    setUser(newUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('lostlink_token');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const hydrateUser = async () => {
      const savedToken = localStorage.getItem('lostlink_token');
      if (!savedToken) {
        setLoading(false);
        return;
      }
      try {
        const data = await authService.me();
        setUser(data.user);
        setToken(savedToken);
      } catch (_err) {
        logout();
      } finally {
        setLoading(false);
      }
    };
    hydrateUser();
  }, [logout]);

  const register = useCallback(
    async (payload) => {
      const data = await authService.register(payload);
      persistSession(data.token, data.user);
      return data;
    },
    [persistSession]
  );

  const login = useCallback(
    async (payload) => {
      const data = await authService.login(payload);
      persistSession(data.token, data.user);
      return data;
    },
    [persistSession]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        register,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
