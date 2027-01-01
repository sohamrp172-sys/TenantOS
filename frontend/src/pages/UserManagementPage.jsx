/**
 * UserManagementPage.jsx  –  Week 3 upgrade
 *
 * Now connected to the live backend:
 *   GET    /api/users              → fetch all users
 *   PATCH  /api/users/:id/role     → change role
 *   PATCH  /api/users/:id/status   → activate / deactivate
 *   DELETE /api/users/:id          → delete user
 *   POST   /api/invitations        → send invitation
 */

import { useState, useEffect } from 'react';
import Navbar    from '../components/Navbar';
import Sidebar   from '../components/Sidebar';
import api       from '../services/api';
import { useAuth } from '../hooks/useAuth';
import './UserManagementPage.css';

const ROLES = ['Admin', 'Manager', 'Viewer'];

const statusBadge = (isActive) =>
  isActive
    ? 'user-status-badge user-status-badge--active'
    : 'user-status-badge user-status-badge--inactive';

const UserManagementPage = () => {
  const { user: me } = useAuth();
  const [activeItem, setActiveItem] = useState('users');

  const [users,      setUsers]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  const [search,     setSearch]     = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [notice,     setNotice]     = useState('');

  // Invite modal
  const [inviteOpen,  setInviteOpen]  = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole,  setInviteRole]  = useState('Viewer');
  const [inviteErr,   setInviteErr]   = useState('');
  const [inviting,    setInviting]    = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/users');
      setUsers(res.data.users);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.patch(`/users/${userId}/role`, { role: newRole });
      setNotice('Role updated successfully.');
      fetchUsers();
    } catch (err) {
      setNotice(err.response?.data?.message || 'Failed to update role.');
    }
  };

  const handleToggleStatus = async (userId, currentStatus) => {
    try {
      await api.patch(`/users/${userId}/status`, { isActive: !currentStatus });
      setNotice(`User ${currentStatus ? 'deactivated' : 'activated'}.`);
      fetchUsers();
    } catch (err) {
      setNotice(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleDelete = async (userId, name) => {
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    try {
      await api.delete(`/users/${userId}`);
      setNotice(`${name} deleted.`);
      fetchUsers();
    } catch (err) {
      setNotice(err.response?.data?.message || 'Failed to delete user.');
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) { setInviteErr('Email is required.'); return; }
    try {
      setInviting(true);
      setInviteErr('');
      await api.post('/invitations', { email: inviteEmail.trim(), role: inviteRole });
      setNotice(`Invitation sent to ${inviteEmail.trim()}.`);
      setInviteOpen(false);
      setInviteEmail('');
      setInviteRole('Viewer');
    } catch (err) {
      setInviteErr(err.response?.data?.message || 'Failed to send invitation.');
    } finally {
      setInviting(false);
    }
  };

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchSearch = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchRole   = roleFilter === 'All' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const counts = {
    total:    users.length,
    active:   users.filter((u) => u.isActive).length,
    inactive: users.filter((u) => !u.isActive).length,
  };

  return (
    <div className="users-page-shell">
      <Navbar workspaceName="TenantOS" username={me?.name} role={me?.role} />
      <div className="users-page-body">
        <Sidebar activeItem={activeItem} onItemClick={setActiveItem} />
        <main className="users-page-main">

          <header className="users-page-header">
            <div>
              <h1 className="users-page-title">User Management</h1>
              <p className="users-page-subtitle">Manage your workspace members and roles.</p>
            </div>
            {(me?.role === 'Admin' || me?.role === 'Manager') && (
              <button className="btn-primary users-invite-btn" onClick={() => setInviteOpen(true)}>
                + Invite User
              </button>
            )}
          </header>

          {notice && (
            <div className="users-notice-banner">
              <span>{notice}</span>
              <button className="users-notice-close" onClick={() => setNotice('')}>×</button>
            </div>
          )}

          {/* Summary cards */}
          <section className="users-summary-grid">
            {[
              { label: 'Total Users',    value: counts.total },
              { label: 'Active',         value: counts.active },
              { label: 'Inactive',       value: counts.inactive },
            ].map((c) => (
              <article key={c.label} className="users-summary-card">
                <span className="users-summary-value">{c.value}</span>
                <span className="users-summary-label">{c.label}</span>
              </article>
            ))}
          </section>

          {loading && <p style={{ padding: '2rem', color: '#64748B' }}>Loading users…</p>}
          {error   && <p style={{ padding: '2rem', color: '#DC2626' }}>{error}</p>}

          {!loading && !error && (
            <section className="users-panel">
              <div className="users-panel-header">
                <div className="users-panel-title-group">
                  <h2 className="users-panel-title">Workspace Users</h2>
                  <span className="users-panel-badge">{filtered.length} of {counts.total}</span>
                </div>
                <div className="users-toolbar">
                  <input
                    type="search"
                    className="users-search-input"
                    placeholder="Search by name or email…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <select
                    className="users-filter-select"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                  >
                    <option value="All">All Roles</option>
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>

              <div className="users-table-responsive">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>Name</th><th>Email</th><th>Role</th>
                      <th>Status</th><th>Joined</th>
                      {me?.role === 'Admin' && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan={6} className="users-empty-cell">No users found.</td></tr>
                    ) : filtered.map((u) => (
                      <tr key={u.id}>
                        <td className="user-name-cell">{u.name}</td>
                        <td className="user-email-cell">{u.email}</td>
                        <td>
                          {me?.role === 'Admin' && String(u.id) !== String(me?.id) ? (
                            <select
                              value={u.role}
                              onChange={(e) => handleRoleChange(u.id, e.target.value)}
                              style={{ fontSize: '0.85rem', padding: '2px 6px', borderRadius: '4px', border: '1px solid #CBD5E1' }}
                            >
                              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                            </select>
                          ) : u.role}
                        </td>
                        <td>
                          <span className={statusBadge(u.isActive)}>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                        {me?.role === 'Admin' && (
                          <td>
                            <div className="users-actions-cell">
                              {String(u.id) !== String(me?.id) && (
                                <>
                                  <button
                                    className="user-action-btn"
                                    onClick={() => handleToggleStatus(u.id, u.isActive)}
                                  >
                                    {u.isActive ? 'Deactivate' : 'Activate'}
                                  </button>
                                  <button
                                    className="user-action-btn user-action-btn--danger"
                                    onClick={() => handleDelete(u.id, u.name)}
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Invite modal */}
      {inviteOpen && (
        <div className="users-modal-backdrop" onClick={() => setInviteOpen(false)}>
          <div className="users-modal" onClick={(e) => e.stopPropagation()}>
            <div className="users-modal-header">
              <h2 className="users-modal-title">Invite User</h2>
              <button className="users-modal-close" onClick={() => setInviteOpen(false)}>×</button>
            </div>
            <form className="users-modal-form" onSubmit={handleInvite}>
              <div className="users-form-field">
                <label className="users-form-label">Email</label>
                <input
                  type="email"
                  className="users-form-input"
                  placeholder="user@company.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>
              <div className="users-form-field">
                <label className="users-form-label">Role</label>
                <select
                  className="users-form-input"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                >
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              {inviteErr && <p style={{ color: '#DC2626', fontSize: '0.85rem', margin: '0' }}>{inviteErr}</p>}
              <div className="users-modal-footer">
                <button type="button" className="users-cancel-btn" onClick={() => setInviteOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={inviting}>
                  {inviting ? 'Sending…' : 'Send Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagementPage;
