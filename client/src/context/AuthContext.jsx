import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth.api';
import { AuthContext } from '../hooks/useAuth';
import {
  clearAccessToken,
  registerSessionExpiredHandler,
  setAccessToken,
} from '../api/axios';

// Deduplicate initial silent refresh + /me across React StrictMode double-mount
let bootstrapPromise = null;

const restoreSession = async () => {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      await authApi.refresh();
      const meData = await authApi.getMe();
      return meData?.user || null;
    })().finally(() => {
      bootstrapPromise = null;
    });
  }
  return bootstrapPromise;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Initial silent session check on mount
  useEffect(() => {
    let active = true;

    const initAuth = async () => {
      try {
        const restoredUser = await restoreSession();
        if (active) {
          setUser(restoredUser);
        }
      } catch {
        clearAccessToken();
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    initAuth();

    return () => {
      active = false;
    };
  }, []);

  // Handle mid-session refresh failure triggered by the Axios interceptor
  useEffect(() => {
    return registerSessionExpiredHandler(() => {
      clearAccessToken();
      setUser(null);
      queryClient.clear();
      navigate('/login', { replace: true });
    });
  }, [navigate, queryClient]);

  const login = useCallback(async (email, password) => {
    const data = await authApi.login({ email, password });
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async ({ name, email, password, role }) => {
    const data = await authApi.register({ name, email, password, role });
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Proceed with local cleanup even if server logout fails
    } finally {
      clearAccessToken();
      setUser(null);
      queryClient.clear();
      navigate('/login', { replace: true });
    }
  }, [navigate, queryClient]);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
