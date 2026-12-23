/**
 * App.jsx
 *
 * The root component. Decides what to render based on tenant loading state,
 * authentication state, and React Router routes.
 *
 * Flow:
 *   1. TenantContext is fetching → show loading spinner
 *   2. Fetch failed (404 / 403 / 400) → show ErrorPage
 *   3. Tenant loaded successfully → render app routes with ProtectedRoute guards
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useTenant } from './hooks/useTenant';
import { useAuth } from './context/AuthContext';
import ErrorPage from './components/ErrorPage';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import TenantAdminDashboard from './pages/TenantAdminDashboard';
import UserManagementPage from './pages/UserManagementPage';
import RolesPermissionsPage from './pages/RolesPermissionsPage';
import UsageBillingPage from './pages/UsageBillingPage';
import InvitationsPage from './pages/InvitationsPage';
import BrandingSettingsPage from './pages/BrandingSettingsPage';

const App = () => {
  const { loading, error } = useTenant();
  const { user, isAuthenticated, isLoading } = useAuth();

  // ── Tenant loading state ────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner" />
        <p>Loading your workspace…</p>
      </div>
    );
  }

  // ── Tenant error state ──────────────────────────────────────────────────────
  if (error) {
    return (
      <ErrorPage
        status={error.status}
        message={error.message}
        errorType={error.errorType}
      />
    );
  }

  // Redirect authenticated users away from public login routes
  const authenticatedHome =
    user?.role === 'Super Admin' ? '/super-admin' : '/dashboard';

  const loginElement = isAuthenticated ? (
    <Navigate to={authenticatedHome} replace />
  ) : (
    <LoginPage />
  );

  // ── Success: tenant is loaded ───────────────────────────────────────────────
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={loginElement} />
        <Route path="/login" element={loginElement} />

        {/* Super Admin only */}
        <Route
          element={
            <ProtectedRoute
              isAuthenticated={isAuthenticated}
              isLoading={isLoading}
              userRole={user?.role}
              allowedRoles={['Super Admin']}
              redirectTo="/login"
              unauthorizedTo="/unauthorized"
            />
          }
        >
          <Route path="/super-admin" element={<SuperAdminDashboard />} />
        </Route>

        {/* All authenticated roles */}
        <Route
          element={
            <ProtectedRoute
              isAuthenticated={isAuthenticated}
              isLoading={isLoading}
              userRole={user?.role}
              redirectTo="/login"
              unauthorizedTo="/unauthorized"
            />
          }
        >
          <Route path="/dashboard" element={<TenantAdminDashboard />} />
        </Route>

        {/* Super Admin, Tenant Admin, Manager */}
        <Route
          element={
            <ProtectedRoute
              isAuthenticated={isAuthenticated}
              isLoading={isLoading}
              userRole={user?.role}
              allowedRoles={['Super Admin', 'Tenant Admin', 'Manager']}
              redirectTo="/login"
              unauthorizedTo="/unauthorized"
            />
          }
        >
          <Route path="/users" element={<UserManagementPage />} />
          <Route path="/invitations" element={<InvitationsPage />} />
        </Route>

        {/* Super Admin, Tenant Admin */}
        <Route
          element={
            <ProtectedRoute
              isAuthenticated={isAuthenticated}
              isLoading={isLoading}
              userRole={user?.role}
              allowedRoles={['Super Admin', 'Tenant Admin']}
              redirectTo="/login"
              unauthorizedTo="/unauthorized"
            />
          }
        >
          <Route path="/roles" element={<RolesPermissionsPage />} />
          <Route path="/billing" element={<UsageBillingPage />} />
          <Route path="/settings/branding" element={<BrandingSettingsPage />} />
        </Route>

        {/* Insufficient permissions fallback */}
        <Route
          path="/unauthorized"
          element={
            <ErrorPage
              status={403}
              errorType="Unauthorized"
              message="You do not have permission to access this page."
            />
          }
        />

        {/* Catch-all → redirect to login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
