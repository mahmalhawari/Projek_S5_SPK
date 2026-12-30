/**
 * Context Autentikasi Admin — LaptopRank IUQI
 *
 * Menggunakan endpoint REST API backend (/auth/login) dan menyimpan
 * access token di localStorage agar otomatis disertakan oleh src/services/api.js.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  loginAdmin,
  logoutAdmin,
  loadToken,
  getStoredAdminUser,
  clearAuthSession
} from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    const token = loadToken();
    if (!token) return null;
    return (
      getStoredAdminUser() || {
        id: 'admin',
        email: 'admin',
        name: 'Administrator',
        role: 'admin'
      }
    );
  });
  const [authNotice, setAuthNotice] = useState('');

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuthSession();
      setAdmin(null);
      setAuthNotice('Sesi admin berakhir atau token tidak valid. Silakan masuk kembali.');
    };

    window.addEventListener('laptoprank:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('laptoprank:unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async (email, password) => {
    setAuthNotice('');
    const { data, error } = await loginAdmin(email, password);
    if (error || !data) {
      return {
        success: false,
        error: error || 'Login gagal. Periksa email dan password Anda.'
      };
    }

    const resolvedAdmin = data.user || {
      id: 'admin',
      email,
      name: 'Administrator',
      role: 'admin'
    };
    setAdmin(resolvedAdmin);
    return { success: true, admin: resolvedAdmin };
  }, []);

  const logout = useCallback(async () => {
    await logoutAdmin();
    setAdmin(null);
    setAuthNotice('');
    // Ganti semua entry /admin di history dengan / agar Back
    // tidak bisa kembali ke halaman admin tanpa login ulang
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      window.history.replaceState(null, '', '/');
    }
  }, []);

  const requireLogin = useCallback(() => {
    clearAuthSession();
    setAdmin(null);
    setAuthNotice('');
  }, []);

  const isLoggedIn = Boolean(admin && loadToken());

  return (
    <AuthContext.Provider
      value={{
        admin,
        isLoggedIn,
        loading: false,
        authMode: 'api',
        authNotice,
        login,
        logout,
        requireLogin
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  return ctx;
}
