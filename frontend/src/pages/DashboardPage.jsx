/**
 * DashboardPage.jsx  –  Week 3 upgrade
 *
 * Now fetches live data from:
 *   GET /api/users/me     → logged-in user's profile
 *   GET /api/users        → user list for team count
 *   GET /api/invitations  → pending invitation count
 *
 * Falls back gracefully if the user is a Viewer (no access to /api/users).
 */

import { useEffect, useState } from 'react';
import { useNavigate }         from 'react-router-dom';
import { useTenant }           from '../hooks/useTenant';
import { useAuth }             from '../hooks/useAuth';
import api                     from '../services/api';

const DashboardPage = () => {
  const { tenant }          = useTenant();
  const { user, logout }    = useAuth();
  const navigate            = useNavigate();

  const [stats, setStats]       = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoadingStats(true);
        const [usersRes, invitesRes] = await Promise.allSettled([
          api.get('/users'),
          api.get('/invitations'),
        ]);

        const users   = usersRes.status   === 'fulfilled' ? usersRes.value.data   : null;
        const invites = invitesRes.status === 'fulfilled' ? invitesRes.value.data : null;

        setStats({
          totalUsers:      users?.count   ?? '—',
          activeUsers:     users?.users?.filter((u) => u.isActive).length ?? '—',
          pendingInvites:  invites?.invitations?.filter((i) => i.status === 'pending').length ?? '—',
          adminCount:      users?.users?.filter((u) => u.role === 'Admin').length ?? '—',
        });
      } catch {
        setStats(null);
      } finally {
        setLoadingStats(false);
      }
    };
    fetchStats();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const primaryColor = tenant?.branding?.primaryColor || '#2563EB';

  return (
    <div style={s.page}>
      {/* Sidebar */}
      <aside style={s.sidebar}>
        <div style={{ ...s.sidebarBrand, background: primaryColor }}>
          <span style={s.brandText}>{tenant?.name?.[0] || 'T'}</span>
        </div>
        {[
          { label: 'Dashboard',   path: '/dashboard',         icon: '⊞' },
          { label: 'Users',       path: '/users',             icon: '👥' },
          { label: 'Roles',       path: '/roles',             icon: '🔑' },
          { label: 'Invitations', path: '/invitations',       icon: '✉️' },
          { label: 'Branding',    path: '/settings/branding', icon: '🎨' },
          { label: 'Billing',     path: '/billing',           icon: '💳' },
        ].map((item) => (
          <button
            key={item.path}
            style={{
              ...s.navItem,
              ...(window.location.pathname === item.path ? { background: primaryColor + '22', color: primaryColor, fontWeight: 700 } : {}),
            }}
            onClick={() => navigate(item.path)}
          >
            <span style={s.navIcon}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </aside>

      {/* Main */}
      <div style={s.main}>
        {/* Top bar */}
        <header style={s.topbar}>
          <div>
            <h1 style={s.pageTitle}>Dashboard</h1>
            <p style={s.pageSubtitle}>{tenant?.name} workspace</p>
          </div>
          <div style={s.topbarRight}>
            <span style={s.userBadge}>{user?.role}</span>
            <span style={s.userName}>{user?.name}</span>
            <button onClick={handleLogout} style={s.logoutBtn}>Sign out</button>
          </div>
        </header>

        {/* Company banner */}
        <div style={{ ...s.banner, background: primaryColor }}>
          {tenant?.branding?.logoUrl && (
            <img
              src={tenant.branding.logoUrl}
              alt="logo"
              style={s.logo}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          )}
          <div>
            <h2 style={s.bannerTitle}>Welcome back, {user?.name?.split(' ')[0]} 👋</h2>
            <p style={s.bannerSub}>{tenant?.branding?.companyTagline || `${tenant?.name} workspace`}</p>
          </div>
        </div>

        {/* Stats grid */}
        <section style={s.statsGrid}>
          {[
            { label: 'Total Users',     value: loadingStats ? '…' : stats?.totalUsers,     icon: '👥', color: '#EFF6FF', border: '#BFDBFE' },
            { label: 'Active Users',    value: loadingStats ? '…' : stats?.activeUsers,    icon: '✅', color: '#F0FDF4', border: '#BBF7D0' },
            { label: 'Pending Invites', value: loadingStats ? '…' : stats?.pendingInvites, icon: '✉️', color: '#FFFBEB', border: '#FDE68A' },
            { label: 'Admins',          value: loadingStats ? '…' : stats?.adminCount,     icon: '🔑', color: '#FDF4FF', border: '#E9D5FF' },
          ].map((card) => (
            <div key={card.label} style={{ ...s.statCard, background: card.color, border: `1px solid ${card.border}` }}>
              <span style={s.statIcon}>{card.icon}</span>
              <span style={s.statValue}>{card.value}</span>
              <span style={s.statLabel}>{card.label}</span>
            </div>
          ))}
        </section>

        {/* Profile card */}
        <section style={s.profileCard}>
          <h3 style={s.sectionTitle}>Your Profile</h3>
          <div style={s.profileGrid}>
            {[
              { label: 'Name',    value: user?.name },
              { label: 'Email',   value: user?.email },
              { label: 'Role',    value: user?.role },
              { label: 'Company', value: tenant?.name },
            ].map((row) => (
              <div key={row.label} style={s.profileRow}>
                <span style={s.profileLabel}>{row.label}</span>
                <span style={row.label === 'Role'
                  ? { ...s.profileValue, background: primaryColor, color: '#fff', padding: '2px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700 }
                  : s.profileValue}>{row.value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Quick actions */}
        {(user?.role === 'Admin' || user?.role === 'Manager') && (
          <section style={s.quickActions}>
            <h3 style={s.sectionTitle}>Quick Actions</h3>
            <div style={s.actionGrid}>
              {[
                { label: 'Manage Users',  path: '/users',       icon: '👥' },
                { label: 'Send Invite',   path: '/invitations', icon: '✉️' },
                { label: 'Manage Roles',  path: '/roles',       icon: '🔑' },
                { label: 'Branding',      path: '/settings/branding', icon: '🎨' },
              ].map((action) => (
                <button
                  key={action.path}
                  style={{ ...s.actionBtn, borderColor: primaryColor, color: primaryColor }}
                  onClick={() => navigate(action.path)}
                >
                  <span style={{ fontSize: '1.4rem' }}>{action.icon}</span>
                  {action.label}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

const s = {
  page:         { display: 'flex', minHeight: '100vh', background: '#F8FAFC', fontFamily: 'system-ui, sans-serif' },
  sidebar:      { width: '220px', background: '#fff', borderRight: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', padding: '0 0 1rem', flexShrink: 0 },
  sidebarBrand: { height: '56px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' },
  brandText:    { color: '#fff', fontSize: '1.5rem', fontWeight: 900 },
  navItem:      { display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.6rem 1.2rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.9rem', color: '#475569', textAlign: 'left', width: '100%', transition: 'background 0.15s' },
  navIcon:      { fontSize: '1rem', width: '20px' },
  main:         { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 },
  topbar:       { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 2rem', background: '#fff', borderBottom: '1px solid #E2E8F0' },
  pageTitle:    { fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 },
  pageSubtitle: { fontSize: '0.8rem', color: '#94A3B8', margin: 0 },
  topbarRight:  { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  userBadge:    { background: '#EFF6FF', color: '#2563EB', padding: '2px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 },
  userName:     { fontSize: '0.9rem', color: '#334155', fontWeight: 600 },
  logoutBtn:    { background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '0.4rem 0.9rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 },
  banner:       { margin: '1.5rem 2rem 0', borderRadius: '12px', padding: '1.5rem 2rem', display: 'flex', alignItems: 'center', gap: '1.5rem' },
  logo:         { height: '48px', background: 'rgba(255,255,255,0.2)', borderRadius: '8px', padding: '4px 8px', objectFit: 'contain' },
  bannerTitle:  { color: '#fff', fontSize: '1.3rem', fontWeight: 800, margin: 0 },
  bannerSub:    { color: 'rgba(255,255,255,0.8)', fontSize: '0.875rem', margin: '4px 0 0' },
  statsGrid:    { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', margin: '1.5rem 2rem 0' },
  statCard:     { borderRadius: '10px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' },
  statIcon:     { fontSize: '1.4rem' },
  statValue:    { fontSize: '2rem', fontWeight: 800, color: '#0F172A' },
  statLabel:    { fontSize: '0.8rem', color: '#64748B', fontWeight: 500 },
  profileCard:  { margin: '1.5rem 2rem 0', background: '#fff', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '1.25rem 1.5rem' },
  sectionTitle: { fontSize: '1rem', fontWeight: 700, color: '#0F172A', marginBottom: '1rem', marginTop: 0 },
  profileGrid:  { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' },
  profileRow:   { background: '#F8FAFC', borderRadius: '8px', padding: '0.75rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' },
  profileLabel: { fontSize: '0.7rem', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 },
  profileValue: { fontSize: '0.9rem', color: '#0F172A', fontWeight: 500 },
  quickActions: { margin: '1.5rem 2rem 2rem', background: '#fff', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '1.25rem 1.5rem' },
  actionGrid:   { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem' },
  actionBtn:    { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '1rem', background: '#fff', border: '1.5px solid', borderRadius: '10px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, transition: 'all 0.15s' },
};

export default DashboardPage;
