/**
 * DashboardPage.jsx
 *
 * Temporary dashboard shown after login until Deepak's full dashboard
 * is merged into main. Shows the company name, logged-in user and
 * a logout button so the full auth flow can be tested end-to-end today.
 */

import { useNavigate } from 'react-router-dom';
import { useTenant } from '../hooks/useTenant';
import { useAuth } from '../hooks/useAuth';

const DashboardPage = () => {
  const { tenant } = useTenant();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>

        {/* Header strip in company color */}
        <div style={styles.header}>
          {tenant?.branding?.logoUrl && (
            <img
              src={tenant.branding.logoUrl}
              alt="logo"
              style={styles.logo}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          )}
          <div>
            <h1 style={styles.company}>{tenant?.name}</h1>
            <p style={styles.tagline}>{tenant?.branding?.companyTagline}</p>
          </div>
        </div>

        {/* User info */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>You are logged in</h2>
          <div style={styles.infoGrid}>
            <div style={styles.infoBox}>
              <span style={styles.label}>Name</span>
              <span style={styles.value}>{user?.name}</span>
            </div>
            <div style={styles.infoBox}>
              <span style={styles.label}>Email</span>
              <span style={styles.value}>{user?.email}</span>
            </div>
            <div style={styles.infoBox}>
              <span style={styles.label}>Role</span>
              <span style={{ ...styles.value, ...styles.badge }}>{user?.role}</span>
            </div>
            <div style={styles.infoBox}>
              <span style={styles.label}>Company</span>
              <span style={styles.value}>{tenant?.subdomain}</span>
            </div>
          </div>
        </div>

        {/* Coming soon note */}
        <div style={styles.notice}>
          <strong>Full dashboard coming in Week 3</strong> — user management,
          roles, branding settings and usage tracking are being built by the team.
        </div>

        <button onClick={handleLogout} style={styles.logoutBtn}>
          Sign Out
        </button>
      </div>
    </div>
  );
};

const styles = {
  page:         { minHeight: '100vh', background: 'var(--color-bg)', padding: '2rem', display: 'flex', justifyContent: 'center' },
  card:         { background: 'var(--color-surface)', borderRadius: '12px', boxShadow: 'var(--shadow-md)', width: '100%', maxWidth: '700px', overflow: 'hidden' },
  header:       { background: 'var(--color-primary)', padding: '1.5rem 2rem', display: 'flex', alignItems: 'center', gap: '1rem' },
  logo:         { height: '40px', objectFit: 'contain', background: 'rgba(255,255,255,0.15)', borderRadius: '6px', padding: '4px 8px' },
  company:      { color: '#fff', fontSize: '1.4rem', fontWeight: '800', margin: 0 },
  tagline:      { color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem', margin: 0 },
  section:      { padding: '1.5rem 2rem' },
  sectionTitle: { fontSize: '1rem', fontWeight: '700', color: 'var(--color-text)', marginBottom: '1rem' },
  infoGrid:     { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' },
  infoBox:      { background: 'var(--color-bg)', borderRadius: '8px', padding: '0.75rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' },
  label:        { fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600' },
  value:        { fontSize: '0.95rem', color: 'var(--color-text)', fontWeight: '500' },
  badge:        { background: 'var(--color-primary)', color: '#fff', padding: '2px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: '700', display: 'inline-block', width: 'fit-content' },
  notice:       { margin: '0 2rem', background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '8px', padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#1E40AF' },
  logoutBtn:    { display: 'block', margin: '1.5rem 2rem 2rem', padding: '0.65rem 1.5rem', background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '0.9rem' },
};

export default DashboardPage;
