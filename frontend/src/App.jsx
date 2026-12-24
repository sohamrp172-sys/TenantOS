/**
 * App.jsx
 *
 * Root component.
 * - Loading/error states handled by TenantContext (already in main.jsx)
 * - AuthProvider wraps all routes so every page can call useAuth()
 * - ProtectedRoute blocks unauthenticated users from /dashboard and /admin
 *
 * Route layout:
 *   /           → redirects to /login
 *   /login      → LoginPage  (public)
 *   /dashboard  → DashboardPage (protected)
 *   /admin      → SuperAdminDashboard (protected) — Deepak's branch
 *   *           → redirects to /login
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useTenant } from './hooks/useTenant';
import LoginPage     from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ErrorPage     from './components/ErrorPage';
import ProtectedRoute from './components/ProtectedRoute';

// SuperAdminDashboard lives in Deepak's branch.
// Use a stub until that branch is merged so the app doesn't crash.
let SuperAdminDashboard;
try {
  SuperAdminDashboard = require('./pages/SuperAdminDashboard').default;
} catch {
  SuperAdminDashboard = () => (
    <div style={{ padding: '2rem' }}>
      Super Admin Dashboard – merging from Deepak's branch in Week 3
    </div>
  );
}

const App = () => {
  const { tenant, loading, error } = useTenant();

  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner" />
        <p>Loading your workspace…</p>
      </div>
    );
  }

  if (error) {
    return (
      <ErrorPage
        status={error.status}
        message={error.message}
        errorType={error.errorType}
      />
    );
  }

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/"          element={<Navigate to="/login" replace />} />
          <Route path="/login"     element={<LoginPage />} />
          <Route path="/dashboard" element={
            <ProtectedRoute><DashboardPage /></ProtectedRoute>
          } />
          <Route path="/admin"     element={
            <ProtectedRoute><SuperAdminDashboard /></ProtectedRoute>
          } />
          <Route path="*"          element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
