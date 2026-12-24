/**
 * useAuth.js  –  convenience hook for the AuthContext
 *
 * Usage:
 *   import { useAuth } from '../hooks/useAuth';
 *   const { user, login, logout, isLoggedIn, loading, error } = useAuth();
 */

import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an <AuthProvider>');
  }
  return context;
};
