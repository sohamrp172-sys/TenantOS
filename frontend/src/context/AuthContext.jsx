/**
 * AuthContext.jsx
 *
 * Manages the logged-in user state across the whole app.
 * On mount it reads from localStorage so the user stays logged in
 * after a page refresh.
 *
 * Usage:
 *   import { useAuth } from '../hooks/useAuth';
 *   const { user, login, logout, isLoggedIn } = useAuth();
 */

import { createContext, useState } from 'react';
import { login as apiLogin, logout as apiLogout, getStoredUser } from '../services/authService';

export const AuthContext = createContext({
  user: null,
  isLoggedIn: false,
  loading: false,
  error: null,
  login: async () => {},
  logout: () => {},
});

// Re-export useAuth here so components that import it from AuthContext directly also work
export { useAuth } from '../hooks/useAuth';

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(getStoredUser);   // restore from localStorage
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  const login = async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      const { user: loggedIn } = await apiLogin(email, password);
      setUser(loggedIn);
      return loggedIn;
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Check your email and password.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    apiLogout();
    setUser(null);
    setError(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoggedIn: !!user, loading, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
