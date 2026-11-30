import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loginUser as apiLoginUser, registerUser as apiRegisterUser, getCurrentUser } from '../services/api';

const AuthContext = createContext(null);

const TOKEN_KEY = 'cyclewell_auth_token';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore and verify user session whenever token changes
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      if (!token) {
        if (isMounted) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const response = await getCurrentUser(token);
        if (isMounted) {
          if (response?.data?.user) {
            setUser(response.data.user);
          } else {
            // Token invalid or unexpected structure
            localStorage.removeItem(TOKEN_KEY);
            setToken(null);
            setUser(null);
          }
        }
      } catch (error) {
        if (isMounted) {
          // Token expired or server rejected
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, [token]);

  /**
   * Login user with credentials
   * @param {{ email: string, password: string }} credentials
   */
  const login = useCallback(async (credentials) => {
    try {
      const response = await apiLoginUser(credentials);
      const authToken = response?.data?.token;
      const authUser = response?.data?.user;

      if (!authToken || !authUser) {
        throw new Error('Authentication succeeded but received incomplete session data.');
      }

      localStorage.setItem(TOKEN_KEY, authToken);
      setToken(authToken);
      setUser(authUser);
      return authUser;
    } catch (error) {
      throw error;
    }
  }, []);

  /**
   * Register user with data
   * @param {{ fullName: string, email: string, password: string, cycleSettings?: object }} userData
   */
  const register = useCallback(async (userData) => {
    try {
      const response = await apiRegisterUser(userData);
      const authToken = response?.data?.token;
      const authUser = response?.data?.user;

      if (!authToken || !authUser) {
        throw new Error('Registration succeeded but received incomplete session data.');
      }

      localStorage.setItem(TOKEN_KEY, authToken);
      setToken(authToken);
      setUser(authUser);
      return authUser;
    } catch (error) {
      throw error;
    }
  }, []);

  /**
   * Logout user and clear stored credentials
   */
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  /**
   * Refresh authenticated user profile (e.g. after updating preferences)
   */
  const refreshUser = useCallback(async () => {
    if (!token) return null;
    try {
      const response = await getCurrentUser(token);
      if (response?.data?.user) {
        setUser(response.data.user);
        return response.data.user;
      }
      return null;
    } catch (error) {
      return null;
    }
  }, [token]);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
