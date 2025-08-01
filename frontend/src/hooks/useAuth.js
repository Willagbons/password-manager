import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../utils/api';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [masterPassword, setMasterPassword] = useState('');

  useEffect(() => {
    // Check if user has set up master password
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const response = await api.get('/api/health');
      if (response.status === 200) {
        // API is running, check if master password is set
        try {
          await api.post('/api/verify', { masterPassword: 'test' });
          // If this doesn't throw an error, master password is set
          setIsLoading(false);
        } catch (error) {
          if (error.response?.status === 404) {
            // No master password set yet
            setIsAuthenticated(false);
            setIsLoading(false);
          } else {
            setIsLoading(false);
          }
        }
      }
    } catch (error) {
      console.error('API not available:', error);
      setIsLoading(false);
    }
  };

  const login = async (password) => {
    try {
      const response = await api.post('/api/verify', { masterPassword: password });
      if (response.data.verified) {
        setMasterPassword(password);
        setIsAuthenticated(true);
        toast.success('Successfully logged in!');
        return true;
      }
    } catch (error) {
      if (error.response?.status === 401) {
        toast.error('Incorrect master password');
      } else {
        toast.error('Login failed. Please try again.');
      }
    }
    return false;
  };

  const setupMasterPassword = async (password) => {
    try {
      const response = await api.post('/api/init', { masterPassword: password });
      if (response.status === 200) {
        setMasterPassword(password);
        setIsAuthenticated(true);
        toast.success('Master password set successfully!');
        return true;
      }
    } catch (error) {
      if (error.response?.status === 400) {
        toast.error('Master password already set');
      } else {
        toast.error('Failed to set master password. Please try again.');
      }
    }
    return false;
  };

  const logout = () => {
    setMasterPassword('');
    setIsAuthenticated(false);
    toast.success('Logged out successfully');
  };

  const value = {
    isAuthenticated,
    isLoading,
    masterPassword,
    login,
    setupMasterPassword,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
} 