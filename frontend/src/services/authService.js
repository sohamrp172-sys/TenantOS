/**
 * authService.js  –  login, register and current-user API calls
 *
 * All auth calls go through the shared Axios instance so the JWT
 * and tenant header are handled automatically.
 */

import api from './api';

/**
 * Log in with email and password.
 * Returns { token, user: { id, name, email, role } }
 * Saves the token and user to localStorage so they survive a page refresh.
 */
export const login = async (email, password) => {
  const res = await api.post('/auth/login', { email, password });
  const { token, user } = res.data;
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  return { token, user };
};

/**
 * Register the first admin for a new company.
 * Body: { companyName, subdomain, adminName, adminEmail, password }
 */
export const registerCompany = async (formData) => {
  const res = await api.post('/tenants/register', formData);
  return res.data;
};

/**
 * Get the current logged-in user's profile from the backend.
 * This is the route used in the mid-project review security demo.
 */
export const getMe = async () => {
  const res = await api.get('/me');
  return res.data;
};

/**
 * Log out: clear stored token and user.
 */
export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

/**
 * Read the stored user from localStorage (no API call).
 * Returns null if not logged in.
 */
export const getStoredUser = () => {
  const raw = localStorage.getItem('user');
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
};
