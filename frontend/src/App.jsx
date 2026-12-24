/**
 * App.jsx
 *
 * Root component. Decides what to show based on tenant loading state.
 * Wraps all routes in AuthProvider so every page can access the logged-in user.
 *
 * Route layout:
 *   /           → redirects to /login
 *   /login      → LoginPage (public)
 *   /dashboard  → TenantAdminDashboard (protected – requires login)
 *   /admin      → SuperAdminDashboard  (protected – requires login)
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useTenant } from './hooks/useTenant';
import LoginPage               from './pages/LoginPage';
import ErrorPage               from './components/ErrorPage';

// Lazy imports for dashboard pages (they live in Deepak's branch; we stub
// them here so the app does not crash before that branch is merged).
let TenantAdminDashboard;
let SuperAdminDashboard;
try { TenantAdminDashboard = require('./pages/TenantAdminDashboard').default; } catch { TenantAdminDashboard = () => <div style={{ padding: '2rem' }}>Tenant Dashboard – coming in Week 3</div>; }
try { SuperAdminDashboard  = require('./pages/SuperAdminDashboard').default;  } catch { SuperAdminDashboard  = () => <div style={{ padding: '2rem' }}>Super Admin Dashboard – coming in Week 3</div>; }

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
    return <ErrorPage status={error.status} message={error.message} errorType={error.errorType} />;
  }

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/"          element={<Navigate to="/login" replace />} />
          <Route path="/login"     element={<LoginPage />} />
          <Route path="/dashboard" element={<TenantAdminDashboard />} />
          <Route path="/admin"     element={<SuperAdminDashboard />} />
          <Route path="*"          element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
