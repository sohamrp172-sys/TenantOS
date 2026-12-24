/**
 * LoginPage.jsx
 *
 * Displays the company name and logo from TenantContext.
 * Calls the real POST /api/auth/login endpoint through AuthContext.
 * On success redirects to /dashboard.
 * On failure shows the error message from the backend.
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTenant } from '../hooks/useTenant';
import { useAuth } from '../hooks/useAuth';

const LoginPage = () => {
  const { tenant }              = useTenant();
  const { login, loading, error } = useAuth();
  const navigate                = useNavigate();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch {
      // error is already in AuthContext.error, shown below
    }
  };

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

        {/* Error */}
        {error && <div style={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
              placeholder="you@company.com"
            />
          </label>

          <label style={styles.label}>
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
              placeholder="••••••••"
            />
          </label>

          <button type="submit" disabled={loading} className="btn-primary" style={styles.btn}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p style={styles.footer}>Powered by <strong>TenantOS</strong></p>
      </div>
    </div>
  );
};

const styles = {
  page:        { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-bg)', padding: '1rem' },
  card:        { background: 'var(--color-surface)', borderRadius: '12px', padding: '2.5rem 2rem', width: '100%', maxWidth: '420px', boxShadow: 'var(--shadow-md)', textAlign: 'center' },
  logo:        { maxHeight: '48px', maxWidth: '180px', objectFit: 'contain', marginBottom: '1.25rem' },
  logoFallback:{ width: '56px', height: '56px', borderRadius: '12px', background: 'var(--color-primary)', color: '#fff', fontSize: '1.75rem', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' },
  heading:     { fontSize: '1.4rem', fontWeight: '700', color: 'var(--color-text)', marginBottom: '0.25rem' },
  tagline:     { fontSize: '0.9rem', color: 'var(--color-primary)', marginBottom: '0.5rem', fontStyle: 'italic' },
  sub:         { fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '1.5rem' },
  errorBox:    { background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '6px', color: '#DC2626', padding: '0.6rem 0.8rem', marginBottom: '1rem', fontSize: '0.9rem' },
  form:        { display: 'flex', flexDirection: 'column', gap: '1rem', textAlign: 'left' },
  label:       { display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.875rem', fontWeight: '600', color: 'var(--color-text)' },
  input:       { padding: '0.6rem 0.75rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', fontSize: '0.95rem', outline: 'none' },
  btn:         { marginTop: '0.5rem', width: '100%', padding: '0.75rem' },
  footer:      { marginTop: '1.5rem', fontSize: '0.8rem', color: 'var(--color-text-muted)' },
};

export default LoginPage;
