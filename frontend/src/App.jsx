/**
 * App.jsx
 *
 * Root component. Handles tenant loading/error states, then renders
 * all routes guarded by authentication and role checks.
 *
 * Route map:
 *   /                    → redirect to /login
 *   /login               → LoginPage (public)
 *   /dashboard           → DashboardPage (any authenticated user)
 *   /super-admin         → SuperAdminDashboard (Super Admin only)
 *   /users               → UserManagementPage (Admin, Manager)
 *   /invitations         → InvitationsPage (Admin, Manager)
 *   /roles               → RolesPermissionsPage (Admin)
 *   /billing             → UsageBillingPage (Admin)
 *   /settings/branding   → BrandingSettingsPage (Admin)
 *   /unauthorized        → 403 error page
 *   *                    → redirect to /login
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth }      from './hooks/useAuth';
import { useTenant }    from './hooks/useTenant';
import LoginPage            from './pages/LoginPage';
import DashboardPage        from './pages/DashboardPage';
import ErrorPage            from './components/ErrorPage';
import ProtectedRoute       from './components/ProtectedRoute';
import SuperAdminDashboard  from './pages/SuperAdminDashboard';
import TenantAdminDashboard from './pages/TenantAdminDashboard';
import UserManagementPage   from './pages/UserManagementPage';
import RolesPermissionsPage from './pages/RolesPermissionsPage';
import UsageBillingPage     from './pages/UsageBillingPage';
import InvitationsPage      from './pages/InvitationsPage';
import BrandingSettingsPage from './pages/BrandingSettingsPage';

const AppRoutes = () => {
  // AuthContext exports: user, isLoggedIn, loading, error, login, logout
  const { user, isLoggedIn, loading } = useAuth();

  const authenticatedHome = user?.role === 'Super Admin' ? '/super-admin' : '/dashboard';
  const loginElement = isLoggedIn
    ? <Navigate to={authenticatedHome} replace />
    : <LoginPage />;

  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/"      element={<Navigate to="/login" replace />} />
        <Route path="/login" element={loginElement} />

        {/* Any authenticated user */}
        <Route element={
          <ProtectedRoute
            isAuthenticated={isLoggedIn}
            isLoading={loading}
            redirectTo="/login"
          />
        }>
          <Route path="/dashboard" element={<DashboardPage />} />
        </Route>

        {/* Super Admin only */}
        <Route element={
          <ProtectedRoute
            isAuthenticated={isLoggedIn}
            isLoading={loading}
            userRole={user?.role}
            allowedRoles={['Super Admin']}
            redirectTo="/login"
            unauthorizedTo="/unauthorized"
          />
        }>
          <Route path="/super-admin" element={<SuperAdminDashboard />} />
        </Route>

        {/* Admin + Manager */}
        <Route element={
          <ProtectedRoute
            isAuthenticated={isLoggedIn}
            isLoading={loading}
            userRole={user?.role}
            allowedRoles={['Admin', 'Manager', 'Super Admin', 'Tenant Admin']}
            redirectTo="/login"
            unauthorizedTo="/unauthorized"
          />
        }>
          <Route path="/users"       element={<UserManagementPage />} />
          <Route path="/invitations" element={<InvitationsPage />} />
        </Route>

        {/* Admin only */}
        <Route element={
          <ProtectedRoute
            isAuthenticated={isLoggedIn}
            isLoading={loading}
            userRole={user?.role}
            allowedRoles={['Admin', 'Super Admin', 'Tenant Admin']}
            redirectTo="/login"
            unauthorizedTo="/unauthorized"
          />
        }>
          <Route path="/roles"             element={<RolesPermissionsPage />} />
          <Route path="/billing"           element={<UsageBillingPage />} />
          <Route path="/settings/branding" element={<BrandingSettingsPage />} />
        </Route>

        {/* 403 */}
        <Route path="/unauthorized" element={
          <ErrorPage
            status={403}
            errorType="Unauthorized"
            message="You do not have permission to access this page."
          />
        } />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

const App = () => {
  const { loading, error } = useTenant();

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
      <AppRoutes />
    </AuthProvider>
  );
};

export default App;
