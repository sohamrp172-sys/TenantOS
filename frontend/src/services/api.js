/**
 * api.js  –  Axios instance used by every frontend API call
 *
 * What it does:
 *   - Sets the base URL to /api so Vite's proxy forwards it to the backend
 *   - Automatically adds the JWT token from localStorage to every request
 *   - Automatically adds the x-tenant-id header (from the hostname) for
 *     localhost testing where the subdomain may not resolve
 *   - On a 401 response, clears the stored token and redirects to /login
 *
 * Usage:
 *   import api from '../services/api';
 *   const res = await api.get('/tenants/branding');
 *   const res = await api.post('/auth/login', { email, password });
 */

import axios from 'axios';

// Extract the subdomain from the current hostname.
// abc.localhost → "abc"
// localhost     → null  (Vite running without subdomain)
const getSubdomain = () => {
  const host = window.location.hostname.split(':')[0]; // strip port
  const parts = host.split('.');
  if (parts.length > 1 && parts[0] !== 'www') return parts[0];
  return null;
};

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor ───────────────────────────────────────────────────────
api.interceptors.request.use((config) => {
  // Attach JWT token if one is stored
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Attach tenant header for localhost where subdomain may not resolve
  const subdomain = getSubdomain();
  if (subdomain) {
    config.headers['x-tenant-id'] = subdomain;
  }

  return config;
});

// ── Response interceptor ──────────────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid — clear auth state and go to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
