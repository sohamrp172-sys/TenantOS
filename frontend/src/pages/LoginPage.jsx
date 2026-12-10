/**
 * LoginPage.jsx
 *
 * The login screen for a tenant.
 * Displays the tenant's logo, company name, and primary color.
 * The form is a UI placeholder for now – authentication comes in Week 2.
 *
 * Everything here is driven by the TenantContext:
 *   - Company name in the heading
 *   - Logo from branding.logoUrl
 *   - Primary color applied via CSS variable (set by TenantContext)
 *   - Tagline from branding.companyTagline
 */

import { useState } from 'react';
import { useTenant } from '../hooks/useTenant';

const LoginPage = () => {
  const { tenant } = useTenant();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // tenant is guaranteed to be populated here because App.jsx
  // only renders LoginPage after loading is done and error is null.

  const handleSubmit = (e) => {
    e.preventDefault();
    // Authentication logic goes here in Week 2
    alert(`Login coming in Week 2!\n\nTenant: ${tenant.name}\nEmail: ${email}`);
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
        <form onSubmit={handleSubmit} style={styles.form}>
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
              onChange={(e) => setEmail(e.target.value)}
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
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn-primary" style={styles.button}>
            Sign in
          </button>
        </form>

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
  footer: {
    marginTop: '1.5rem',
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)',
  },
};

export default LoginPage;
