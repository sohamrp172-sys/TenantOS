/**
 * LoginPage.jsx
 *
 * Displays the company name and logo from TenantContext.
 * Calls the real POST /api/auth/login endpoint through AuthContext.
 * On success redirects to /dashboard.
 * On failure shows field-level validation or backend error messages.
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTenant } from '../hooks/useTenant';
import { useAuth } from '../hooks/useAuth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GENERIC_AUTH_ERROR = 'Login failed. Check your email and password.';

const getFriendlyAuthError = (authError) => {
  if (!authError) return '';
  if (
    typeof navigator !== 'undefined' &&
    navigator.onLine === false &&
    authError === GENERIC_AUTH_ERROR
  ) {
    return 'You appear to be offline. Please check your internet connection and try again.';
  }
  return authError;
};

const LoginPage = () => {
  const { tenant }                = useTenant();
  const { login, loading, error } = useAuth();
  const navigate                  = useNavigate();

  const [email, setEmail]                 = useState('');
  const [password, setPassword]           = useState('');
  const [fieldErrors, setFieldErrors]     = useState({ email: '', password: '' });
  const [showAuthError, setShowAuthError] = useState(false);

  const validateForm = (trimmedEmail, rawPassword) => {
    const errors = { email: '', password: '' };

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!rawPassword) {
      errors.password = 'Password is required.';
    }

    return errors;
  };

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: '' }));
    }
    if (showAuthError) {
      setShowAuthError(false);
    }
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: '' }));
    }
    if (showAuthError) {
      setShowAuthError(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const trimmedEmail = email.trim();
    const errors = validateForm(trimmedEmail, password);

    if (errors.email || errors.password) {
      setFieldErrors(errors);
      setShowAuthError(false);
      return;
    }

    setFieldErrors({ email: '', password: '' });
    setShowAuthError(true);

    try {
      await login(trimmedEmail, password);
      navigate('/dashboard');
    } catch {
      // AuthContext stores the backend/network error message in `error`
    }
  };

  const displayAuthError = showAuthError ? getFriendlyAuthError(error) : '';

  return (
    <div style={styles.page}>
      <div style={styles.card}>

        {/* Logo */}
        {tenant?.branding?.logoUrl ? (
          <img
            src={tenant.branding.logoUrl}
            alt={`${tenant.name} logo`}
            style={styles.logo}
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div style={styles.logoFallback}>
            {tenant?.name?.charAt(0) || 'T'}
          </div>
        )}

        <h1 style={styles.heading}>Welcome to {tenant?.name}</h1>

        {tenant?.branding?.companyTagline && (
          <p style={styles.tagline}>{tenant.branding.companyTagline}</p>
        )}

        <p style={styles.sub}>Sign in to your account</p>

        {/* Server / Auth Error */}
        {displayAuthError && (
          <div style={styles.errorBox} role="alert">
            {displayAuthError}
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form} noValidate>
          <div style={styles.field}>
            <label htmlFor="login-email" style={styles.label}>
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={handleEmailChange}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              style={{
                ...styles.input,
                ...(fieldErrors.email ? styles.inputError : {}),
              }}
              placeholder="you@company.com"
            />
            {fieldErrors.email && (
              <span id="login-email-error" style={styles.fieldError}>
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div style={styles.field}>
            <label htmlFor="login-password" style={styles.label}>
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={handlePasswordChange}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              style={{
                ...styles.input,
                ...(fieldErrors.password ? styles.inputError : {}),
              }}
              placeholder="••••••••"
            />
            {fieldErrors.password && (
              <span id="login-password-error" style={styles.fieldError}>
                {fieldErrors.password}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
            style={{
              ...styles.btn,
              ...(loading ? styles.btnDisabled : {}),
            }}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p style={styles.footer}>Powered by <strong>TenantOS</strong></p>
      </div>
    </div>
  );
};

const styles = {
  page:         { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-bg)', padding: '1rem' },
  card:         { background: 'var(--color-surface)', borderRadius: '12px', padding: '2.5rem 2rem', width: '100%', maxWidth: '420px', boxShadow: 'var(--shadow-md)', textAlign: 'center' },
  logo:         { maxHeight: '48px', maxWidth: '180px', objectFit: 'contain', marginBottom: '1.25rem' },
  logoFallback: { width: '56px', height: '56px', borderRadius: '12px', background: 'var(--color-primary)', color: '#fff', fontSize: '1.75rem', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' },
  heading:      { fontSize: '1.4rem', fontWeight: '700', color: 'var(--color-text)', marginBottom: '0.25rem' },
  tagline:      { fontSize: '0.9rem', color: 'var(--color-primary)', marginBottom: '0.5rem', fontStyle: 'italic' },
  sub:          { fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '1.5rem' },
  errorBox:     { background: 'var(--color-error-bg, #FEF2F2)', border: '1px solid #FECACA', borderRadius: '6px', color: 'var(--color-error, #DC2626)', padding: '0.6rem 0.8rem', marginBottom: '1rem', fontSize: '0.9rem', textAlign: 'left' },
  form:         { display: 'flex', flexDirection: 'column', gap: '1rem', textAlign: 'left' },
  field:        { display: 'flex', flexDirection: 'column', gap: '0.3rem' },
  label:        { fontSize: '0.875rem', fontWeight: '600', color: 'var(--color-text)' },
  input:        { padding: '0.6rem 0.75rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', fontSize: '0.95rem', outline: 'none', width: '100%' },
  inputError:   { borderColor: 'var(--color-error, #DC2626)' },
  fieldError:   { fontSize: '0.8rem', color: 'var(--color-error, #DC2626)', fontWeight: '500' },
  btn:          { marginTop: '0.5rem', width: '100%', padding: '0.75rem' },
  btnDisabled:  { opacity: 0.7, cursor: 'not-allowed' },
  footer:       { marginTop: '1.5rem', fontSize: '0.8rem', color: 'var(--color-text-muted)' },
};

export default LoginPage;
