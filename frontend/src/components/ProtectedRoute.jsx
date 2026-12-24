/**
 * ProtectedRoute.jsx
 *
 * Reusable route guard for TenantOS using react-router-dom v6.
 * Protects private routes by checking authentication state and optional
 * role-based permissions before rendering the requested page.
 *
 * Props:
 *   isAuthenticated (boolean)  – Required. Whether the user is logged in.
 *   isLoading       (boolean)  – Optional (default: false). Shows a loading state while session loads.
 *   userRole        (string)   – Optional. Current user's role (e.g. "Tenant Admin").
 *   allowedRoles    (string[]) – Optional. Roles permitted to access this route.
 *   redirectTo      (string)   – Optional (default: "/"). Redirect path when unauthenticated.
 *   unauthorizedTo  (string)   – Optional (default: "/unauthorized"). Redirect path when role is not allowed.
 *   children        (node)     – Optional. Protected element(s); falls back to <Outlet /> for nested routes.
 */

import { Navigate, Outlet, useLocation } from 'react-router-dom';

const ProtectedRoute = ({
  isAuthenticated,
  isLoading = false,
  userRole,
  allowedRoles,
  redirectTo = '/',
  unauthorizedTo = '/unauthorized',
  children,
}) => {
  const location = useLocation();

  // ── 1. Loading State ────────────────────────────────────────────────────────
  // Wait for session/auth verification to finish before deciding to redirect.
  if (isLoading) {
    return (
      <div className="spinner-container" role="status" aria-live="polite">
        <div className="spinner" aria-hidden="true" />
        <p>Checking access permissions…</p>
      </div>
    );
  }

  // ── 2. Authentication Check ─────────────────────────────────────────────────
  // Redirect unauthenticated users to login while preserving the attempted URL
  // in router state so the app can redirect them back after signing in.
  if (!isAuthenticated) {
    return (
      <Navigate
        to={redirectTo}
        replace
        state={{ from: location }}
      />
    );
  }

  // ── 3. Role-Based Access Check (Optional) ───────────────────────────────────
  // If allowedRoles is provided, verify the user's role is permitted.
  // If allowedRoles is omitted, any authenticated user is allowed through.
  const hasRoleRestriction =
    Array.isArray(allowedRoles) && allowedRoles.length > 0;

  if (hasRoleRestriction && (!userRole || !allowedRoles.includes(userRole))) {
    return <Navigate to={unauthorizedTo} replace />;
  }

  // ── 4. Authorized: Render Protected Content ─────────────────────────────────
  return children ?? <Outlet />;
};

export default ProtectedRoute;
