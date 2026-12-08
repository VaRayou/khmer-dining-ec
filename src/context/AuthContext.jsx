import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const token = authService.getToken();
        if (token) {
          if (authService.isTokenExpired(token)) {
            // Attempt seamless JWT refresh using refresh token
            const newToken = await authService.refreshToken();
            if (newToken) {
              const currentUser = authService.getCurrentUser();
              setUser(currentUser);
            } else {
              authService.logout();
              setUser(null);
            }
          } else {
            const currentUser = authService.getCurrentUser();
            setUser(currentUser);
          }
        } else {
          const currentUser = authService.getCurrentUser();
          if (currentUser) setUser(currentUser);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    const result = await authService.login(email, password);
    if (result.success) {
      setUser(result.user);
    }
    setLoading(false);
    return result;
  };

  const register = async (userData) => {
    setLoading(true);
    const result = await authService.register(userData);
    if (result.success) {
      setUser(result.user);
    }
    setLoading(false);
    return result;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const updateProfile = async (data) => {
    const result = await authService.updateProfile(data);
    if (result.success) {
      setUser(result.user);
    }
    return result;
  };

  const role = (user?.role || 'customer').toLowerCase();

  const value = {
    user,
    role,
    token: authService.getToken(),
    loading,
    isAuthenticated: !!user,
    isAdmin: role === 'admin',
    isStaff: role === 'staff',
    isDriver: role === 'driver',
    isCustomer: role === 'customer',
    canAccessAdmin: ['admin', 'staff', 'driver'].includes(role),
    login,
    register,
    logout,
    updateProfile,
    refreshToken: authService.refreshToken,
    isTokenExpired: authService.isTokenExpired,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

