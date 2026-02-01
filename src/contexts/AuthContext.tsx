import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { AuthContextType, AuthState, LoginCredentials } from '@/types/auth';
import { authApi } from '@/services/api';

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  loginAttempts: 0,
  isLocked: false,
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(() => {
    const stored = sessionStorage.getItem('auth_state');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.lockUntil && new Date(parsed.lockUntil) < new Date()) {
          return { ...initialState };
        }
        return {
          ...parsed,
          lockUntil: parsed.lockUntil ? new Date(parsed.lockUntil) : undefined,
        };
      } catch {
        return initialState;
      }
    }
    return initialState;
  });

  useEffect(() => {
    const toStore = {
      ...state,
      lockUntil: undefined,
      loginAttempts: 0,
      isLocked: false,
    };
    sessionStorage.setItem('auth_state', JSON.stringify(toStore));
  }, [state]);

  useEffect(() => {
    if (state.isLocked || state.lockUntil) {
      setState(prev => ({
        ...prev,
        isLocked: false,
        loginAttempts: 0,
        lockUntil: undefined,
      }));
    }
  }, [state.isLocked, state.lockUntil]);

  const login = useCallback(async (credentials: LoginCredentials): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true }));
    try {
      const result = await authApi.login({
        username: credentials.username,
        password: credentials.password,
      });
      if (result.success && result.data) {
        const apiUser = result.data.user;
        const role = apiUser.role === 'ADMIN' ? 'ADMIN' : 'USER';
        setState({
          user: {
            id: apiUser.id,
            username: apiUser.username,
            fullName: apiUser.fullName,
            role,
            isActive: true,
            lastLogin: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          },
          isAuthenticated: true,
          isLoading: false,
          loginAttempts: 0,
          isLocked: false,
        });
        return true;
      } else {
        setState(prev => ({
          ...prev,
          isLoading: false,
          loginAttempts: 0,
          isLocked: false,
          lockUntil: undefined,
        }));
        return false;
      }
    } catch {
      setState(prev => ({
        ...prev,
        isLoading: false,
        loginAttempts: 0,
        isLocked: false,
        lockUntil: undefined,
      }));
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    authApi.logout().catch(() => {});
    setState({
      ...initialState,
      loginAttempts: 0,
    });
    sessionStorage.removeItem('auth_state');
  }, []);

  const changePassword = useCallback(async (oldPassword: string, newPassword: string): Promise<boolean> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    return false;
  }, [state.user]);

  const value: AuthContextType = {
    ...state,
    login,
    logout,
    changePassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
