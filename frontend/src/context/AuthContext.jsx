import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiService } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Restore authenticated session on application mount
  const checkAuthSession = async () => {
    setLoading(true);
    setError(null);
    try {
      const userData = await apiService.getCurrentUser();
      setUser(userData);
    } catch {
      // Unauthenticated or session expired
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuthSession();
  }, []);

  const login = async (email, password) => {
    setError(null);
    try {
      const res = await apiService.login(email, password);
      setUser(res.user);
      return res.user;
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
      throw err;
    }
  };

  const register = async (email, password) => {
    setError(null);
    try {
      const res = await apiService.register(email, password);
      setUser(res.user);
      return res.user;
    } catch (err) {
      setError(err.message || 'Registration failed.');
      throw err;
    }
  };

  const logout = async () => {
    try {
      await apiService.logout();
    } catch {
      // Ignore errors on logout
    } finally {
      setUser(null);
      setError(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        login,
        register,
        logout,
        checkAuthSession,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
