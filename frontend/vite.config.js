import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * vite.config.js
 *
 * Key setting – proxy:
 *   Any request the React app makes to /api/... is automatically
 *   forwarded to the Express backend at http://localhost:5000.
 *
 *   This solves two problems:
 *     1. No CORS errors during development
 *     2. The request reaches the backend with the correct Host header
 *        (e.g. abc.localhost:5173) so the tenant resolver can read it
 *
 * changeOrigin: false – preserves the original Host header so the
 * backend tenant resolver can identify the requested subdomain.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: false,
      },
    },
  },
});
