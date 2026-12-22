import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as authService from './authService';

const AuthContext = createContext(null);

export function getHomeRouteForRole(rol) {
  if (rol === 'cocina') return '/cocina';
  return '/pedidos';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getStoredSession()?.user || null);
  const [isLoading, setIsLoading] = useState(true);

  const handleForcedLogout = useCallback(() => {
    authService.clearStoredSession();
    setUser(null);
  }, []);

  useEffect(() => {
    window.addEventListener('pos:unauthorized', handleForcedLogout);
    return () => window.removeEventListener('pos:unauthorized', handleForcedLogout);
  }, [handleForcedLogout]);

  useEffect(() => {
    let isMounted = true;

    async function verifyExistingSession() {
      const session = authService.getStoredSession();
      if (!session) {
        if (isMounted) setIsLoading(false);
        return;
      }

      try {
        const freshUser = await authService.fetchCurrentProfile();
        if (isMounted) setUser(freshUser);
      } catch (err) {
        // Si el token expiró o fue invalidado (401/403), limpiar sesión
        if (err.status === 401 || err.status === 403) {
          authService.clearStoredSession();
          if (isMounted) setUser(null);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    verifyExistingSession();
    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (username, password) => {
    const loggedUser = await authService.login(username, password);
    setUser(loggedUser);
    return loggedUser;
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  const refreshProfile = async () => {
    const freshUser = await authService.fetchCurrentProfile();
    setUser(freshUser);
    return freshUser;
  };

  const changePassword = async (currentPassword, newPassword) => {
    const updatedUser = await authService.changeOwnPassword(currentPassword, newPassword);
    setUser(updatedUser);
    return updatedUser;
  };

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    login,
    logout,
    refreshProfile,
    changePassword,
    getHomeRouteForRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.');
  }
  return context;
}
