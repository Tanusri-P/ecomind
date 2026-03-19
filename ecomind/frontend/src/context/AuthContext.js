import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../utils/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      authAPI.getMe()
        .then(res => setUser(res.data.user))
        .catch(() => { localStorage.removeItem('token'); localStorage.removeItem('user'); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }

    // Apply accessibility settings
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        const u = JSON.parse(savedUser);
        applyAccessibility(u.accessibilitySettings);
      } catch (e) {}
    }
  }, []);

  const applyAccessibility = (settings) => {
    if (!settings) return;
    const html = document.documentElement;
    if (settings.easyReadMode) html.setAttribute('data-theme', 'light');
    if (settings.highContrast) html.setAttribute('data-contrast', 'high');
    if (settings.fontSize) html.setAttribute('data-fontsize', settings.fontSize);
  };

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { token, user: userData } = res.data;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    applyAccessibility(userData.accessibilitySettings);
    toast.success(`Welcome back, ${userData.name}! 🌱`);
    return userData;
  };

  const register = async (data) => {
    const res = await authAPI.register(data);
    const { token, user: userData } = res.data;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    toast.success('Account created successfully! 🎉');
    return userData;
  };

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-contrast');
    document.documentElement.removeAttribute('data-fontsize');
    toast.success('Logged out successfully');
  }, []);

  const updateUser = useCallback(async (data) => {
    const res = await authAPI.updateProfile(data);
    const updated = res.data.user;
    setUser(updated);
    localStorage.setItem('user', JSON.stringify(updated));
    applyAccessibility(updated.accessibilitySettings);
    return updated;
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await authAPI.getMe();
    setUser(res.data.user);
    localStorage.setItem('user', JSON.stringify(res.data.user));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
