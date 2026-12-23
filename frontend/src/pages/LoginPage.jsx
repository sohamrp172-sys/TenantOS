/**
 * LoginPage.jsx
 *
 * The login screen for a tenant.
 * Displays the tenant's logo, company name, and primary color.
 * Connects to AuthContext for static mock authentication.
 *
 * Everything here is driven by the TenantContext:
 *   - Company name in the heading
 *   - Logo from branding.logoUrl
 *   - Primary color applied via CSS variable (set by TenantContext)
 *   - Tagline from branding.companyTagline
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTenant } from '../hooks/useTenant';
import { useAuth, DEMO_USERS } from '../context/AuthContext';

const LoginPage = () => {
  const { tenant } = useTenant();
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // tenant is guaranteed to be populated here because App.jsx
  // only renders LoginPage after loading is done and error is null.

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');

    const result = login(email, password);

    if (!result.success) {
      setErrorMessage(result.error || 'Invalid email or password.');
      return;
    }

    const targetPath =
      result.user.role === 'Super Admin' ? '/super-admin' : '/dashboard';
    navigate(targetPath, { replace: true });
  };

  const handleFillDemoAccount = (demoUser) => {
    setEmail(demoUser.email);
    setPassword(demoUser.password);
    setErrorMessage('');
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>

        {/* ── Logo ───────────────────────────────────────────────────────── */}
        {tenant.branding?.logoUrl ? (
          <img
            src={tenant.branding.logoUrl}
            alt={`${tenant.name} logo`}
            style={styles.logo}
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div style={styles.logoFallback}>
            {tenant.name.charAt(0)}
          </div>
        )}

        {/* ── Heading ────────────────────────────────────────────────────── */}
        <h1 style={styles.heading}>Welcome to {tenant.name}</h1>

        {tenant.branding?.companyTagline && (
          <p style={styles.tagline}>{tenant.branding.companyTagline}</p>
        )}

        <p style={styles.subheading}>Sign in to your account</p>

        {/* ── Form ───────────────────────────────────────────────────────── */}
        <form onSubmit={handleSubmit} style={styles.form} noValidate>
          {errorMessage && (
            <div style={styles.errorBox} role="alert">
              {errorMessage}
            </div>
          )}

          <div style={styles.field}>
            <label htmlFor="email" style={styles.label}>
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              style={styles.input}
              placeholder="you@company.com"
            />
          </div>

          <div style={styles.field}>
            <label htmlFor="password" style={styles.label}>
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              style={styles.input}
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{
              ...styles.button,
              ...(isLoading ? styles.buttonDisabled : {}),
            }}
            disabled={isLoading}
          >
            {isLoading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {/* ── Demo Credentials Helper ────────────────────────────────────── */}
        <div style={styles.demoBox} aria-label="Demo login credentials">
          <p style={styles.demoTitle}>Demo Accounts (password: password123)</p>
          <div style={styles.demoList}>
            {DEMO_USERS.map((demoUser) => (
              <button
                key={demoUser.id}
                type="button"
                style={styles.demoItemBtn}
                onClick={() => handleFillDemoAccount(demoUser)}
              >
                <span style={styles.demoRole}>{demoUser.role}</span>
                <span style={styles.demoEmail}>{demoUser.email}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Footer note ────────────────────────────────────────────────── */}
        <p style={styles.footer}>
          Powered by <strong>TenantOS</strong>
        </p>
      </div>
    </div>
  );
};

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--color-bg)',
    padding: '1rem',
  },
  card: {
    backgroundColor: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '2.5rem 2rem',
    width: '100%',
    maxWidth: '420px',
    boxShadow: 'var(--shadow-md)',
    textAlign: 'center',
  },
  logo: {
    maxHeight: '48px',
    maxWidth: '180px',
    marginBottom: '1.25rem',
    objectFit: 'contain',
  },
  logoFallback: {
    width: '56px',
    height: '56px',
    borderRadius: '12px',
    backgroundColor: 'var(--color-primary)',
    color: '#fff',
    fontSize: '1.75rem',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1.25rem',
  },
  heading: {
    fontSize: '1.4rem',
    fontWeight: '700',
    color: 'var(--color-text)',
    marginBottom: '0.25rem',
  },
  tagline: {
    fontSize: '0.9rem',
    color: 'var(--color-primary)',
    marginBottom: '0.5rem',
    fontStyle: 'italic',
  },
  subheading: {
    fontSize: '0.9rem',
    color: 'var(--color-text-muted)',
    marginBottom: '1.75rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    textAlign: 'left',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem',
  },
  label: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: 'var(--color-text)',
  },
  input: {
    padding: '0.6rem 0.75rem',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    fontSize: '0.95rem',
    color: 'var(--color-text)',
    outline: 'none',
    width: '100%',
  },
  button: {
    marginTop: '0.5rem',
    width: '100%',
    padding: '0.75rem',
  },
  buttonDisabled: {
    opacity: 0.7,
    cursor: 'not-allowed',
  },
  errorBox: {
    padding: '0.65rem 0.85rem',
    backgroundColor: 'var(--color-error-bg)',
    color: 'var(--color-error)',
    border: '1px solid rgba(220, 38, 38, 0.25)',
    borderRadius: 'var(--radius)',
    fontSize: '0.85rem',
    fontWeight: '500',
  },
  demoBox: {
    marginTop: '1.25rem',
    padding: '0.85rem',
    backgroundColor: 'var(--color-bg)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    textAlign: 'left',
  },
  demoTitle: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'var(--color-text-muted)',
    marginBottom: '0.5rem',
  },
  demoList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  demoItemBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem',
    width: '100%',
    padding: '0.4rem 0.55rem',
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '0.775rem',
    textAlign: 'left',
  },
  demoRole: {
    fontWeight: '600',
    color: 'var(--color-text)',
  },
  demoEmail: {
    color: 'var(--color-text-muted)',
  },
  footer: {
    marginTop: '1.5rem',
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)',
  },
};

export default LoginPage;
