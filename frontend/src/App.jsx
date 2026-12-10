/**
 * App.jsx
 *
 * The root component. Decides what to render based on tenant loading state.
 *
 * Flow:
 *   1. TenantContext is fetching → show loading spinner
 *   2. Fetch failed (404 / 403 / 400) → show ErrorPage
 *   3. Tenant loaded successfully → show the app routes
 *
 * React Router is set up here. Right now we only have the login page.
 * Dashboard, settings, and other routes come in later weeks.
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useTenant } from './hooks/useTenant';
import LoginPage from './pages/LoginPage';
import ErrorPage from './components/ErrorPage';

const App = () => {
  const { tenant, loading, error } = useTenant();

  // ── Loading state ───────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner" />
        <p>Loading your workspace…</p>
      </div>
    );
  }

  // ── Error state ─────────────────────────────────────────────────────────────
  if (error) {
    return (
      <ErrorPage
        status={error.status}
        message={error.message}
        errorType={error.errorType}
      />
    );
  }

  // ── Success: tenant is loaded ───────────────────────────────────────────────
  // tenant is guaranteed non-null here
  return (
    <BrowserRouter>
      <Routes>
        {/* Default route → login page */}
        <Route path="/" element={<LoginPage />} />

        {/* Catch-all → redirect to login */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
