'use client';

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { AuthSession, LoginResponse } from '@/types/auth.types';
import { ENV } from '@/config/env.config';
import { authService } from '@/services/auth.service';

interface AuthContextType {
  session: AuthSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isSuperAdmin: boolean;
  role: string | null;
  login: (data: LoginResponse) => void;
  logout: () => Promise<void>;
  updateSession: (partial: Partial<AuthSession>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Load stored session on initial mount
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem(ENV.AUTH_TOKEN_KEY);
      const storedSession = localStorage.getItem(ENV.USER_SESSION_KEY);

      if (storedToken && storedSession) {
        const parsed = JSON.parse(storedSession) as AuthSession;
        if (parsed.token && parsed.role) {
          setSession(parsed);
        }
      }
    } catch {
      localStorage.removeItem(ENV.AUTH_TOKEN_KEY);
      localStorage.removeItem(ENV.USER_SESSION_KEY);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Login handler
  const login = useCallback((data: LoginResponse) => {
    const authSession: AuthSession = {
      token: data.token,
      role: data.role,
      userId: String(data.userId),
      sessionId: data.sessionId,
      username: data.username,
      name: data.name,
      mobile: data.mobile,
    };

    localStorage.setItem(ENV.AUTH_TOKEN_KEY, data.token);
    localStorage.setItem(ENV.USER_SESSION_KEY, JSON.stringify(authSession));
    setSession(authSession);
    router.push('/dashboard');
  }, [router]);

  // Logout handler
  const logout = useCallback(async () => {
    try {
      if (session?.sessionId) {
        await authService.logout(session.sessionId);
      }
    } finally {
      localStorage.removeItem(ENV.AUTH_TOKEN_KEY);
      localStorage.removeItem(ENV.USER_SESSION_KEY);
      setSession(null);
      router.push('/login');
    }
  }, [session, router]);

  const updateSession = useCallback((partial: Partial<AuthSession>) => {
    setSession((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...partial };
      localStorage.setItem(ENV.USER_SESSION_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const isSuperAdmin = useMemo(() => {
    if (!session?.role) return false;
    const normalized = session.role.toUpperCase();
    return normalized === 'SUPER_ADMIN' || normalized === 'ROLE_SUPER_ADMIN' || normalized === 'ADMIN';
  }, [session?.role]);

  const value = useMemo(
    () => ({
      session,
      isAuthenticated: Boolean(session?.token),
      isLoading,
      isSuperAdmin,
      role: session?.role || null,
      login,
      logout,
      updateSession,
    }),
    [session, isLoading, isSuperAdmin, login, logout, updateSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
