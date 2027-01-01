/**
 * InvitationsPage.jsx  –  Week 3 upgrade
 *
 * Connected to live backend:
 *   GET    /api/invitations        → list all invitations
 *   POST   /api/invitations        → send new invitation
 *   DELETE /api/invitations/:id    → cancel pending invitation
 */

import { useState, useEffect } from 'react';
import Navbar  from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import api     from '../services/api';
import { useAuth } from '../hooks/useAuth';
import './InvitationsPage.css';

const statusClass = (status) => {
  const map = { pending: 'pending', accepted: 'accepted', cancelled: 'cancelled', expired: 'expired' };
  return `invite-status-badge invite-status-badge--${map[status] || 'pending'}`;
};

const InvitationsPage = () => {
  const { user: me } = useAuth();
  const [activeItem, setActiveItem] = useState('invitations');

  const [invitations, setInvitations] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [notice,      setNotice]      = useState('');

  // Invite form
  const [inviteOpen,  setInviteOpen]  = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole,  setInviteRole]  = useState('Viewer');
  const [inviteErr,   setInviteErr]   = useState('');
  const [sending,     setSending]     = useState(false);

  const fetchInvitations = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/invitations');
      setInvitations(res.data.invitations);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load invitations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchInvitations(); }, []);

  const handleCancel = async (id, email) => {
    if (!window.confirm(`Cancel invitation for ${email}?`)) return;
    try {
      await api.delete(`/invitations/${id}`);
      setNotice('Invitation cancelled.');
      fetchInvitations();
    } catch (err) {
      setNotice(err.response?.data?.message || 'Failed to cancel.');
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) { setInviteErr('Email is required.'); return; }
    try {
      setSending(true);
      setInviteErr('');
      await api.post('/invitations', { email: inviteEmail.trim(), role: inviteRole });
      setNotice(`Invitation sent to ${inviteEmail.trim()}.`);
      setInviteOpen(false);
      setInviteEmail('');
      setInviteRole('Viewer');
      fetchInvitations();
    } catch (err) {
      setInviteErr(err.response?.data?.message || 'Failed to send.');
    } finally {
      setSending(false);
    }
  };

  const filtered = invitations.filter(
    (i) => statusFilter === 'all' || i.status === statusFilter
  );

  const counts = {
    total:     invitations.length,
    pending:   invitations.filter((i) => i.status === 'pending').length,
    accepted:  invitations.filter((i) => i.status === 'accepted').length,
    cancelled: invitations.filter((i) => i.status === 'cancelled').length,
  };

  return (
    <div className="invitations-page-shell">
      <Navbar workspaceName="TenantOS" username={me?.name} role={me?.role} />
      <div className="invitations-page-body">
        <Sidebar activeItem={activeItem} onItemClick={setActiveItem} />
        <main className="invitations-page-main">

          <header className="invitations-page-header">
            <div>
              <h1 className="invitations-page-title">Invitations</h1>
              <p className="invitations-page-subtitle">Manage pending and sent invitations.</p>
            </div>
            {(me?.role === 'Admin' || me?.role === 'Manager') && (
              <button className="btn-primary" onClick={() => setInviteOpen(true)}>
                + Send Invitation
              </button>
            )}
          </header>

          {notice && (
            <div className="users-notice-banner">
              <span>{notice}</span>
              <button className="users-notice-close" onClick={() => setNotice('')}>×</button>
            </div>
          )}

          {/* Summary */}
          <section className="users-summary-grid">
            {[
              { label: 'Total Sent',  value: counts.total },
              { label: 'Pending',     value: counts.pending },
              { label: 'Accepted',    value: counts.accepted },
              { label: 'Cancelled',   value: counts.cancelled },
            ].map((c) => (
              <article key={c.label} className="users-summary-card">
                <span className="users-summary-value">{c.value}</span>
                <span className="users-summary-label">{c.label}</span>
              </article>
            ))}
          </section>

          {/* Filter */}
          <div style={{ padding: '0.5rem 0', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: '#64748B', fontWeight: 600 }}>Filter:</span>
            {['all', 'pending', 'accepted', 'cancelled', 'expired'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                style={{
                  padding: '3px 12px', borderRadius: '20px', border: '1px solid #CBD5E1',
                  background: statusFilter === s ? '#2563EB' : '#fff',
                  color: statusFilter === s ? '#fff' : '#475569',
                  fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600,
                }}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>

          {loading && <p style={{ padding: '2rem', color: '#64748B' }}>Loading invitations…</p>}
          {error   && <p style={{ padding: '2rem', color: '#DC2626' }}>{error}</p>}

          {!loading && !error && (
            <section className="users-panel">
              <div className="users-panel-header">
                <h2 className="users-panel-title">Invitation Records</h2>
                <span className="users-panel-badge">{filtered.length}</span>
              </div>
              <div className="users-table-responsive">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>Email</th><th>Role</th><th>Status</th>
                      <th>Invited By</th><th>Expires</th>
                      {me?.role === 'Admin' && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan={6} className="users-empty-cell">No invitations found.</td></tr>
                    ) : filtered.map((inv) => (
                      <tr key={inv.id}>
                        <td className="user-email-cell">{inv.email}</td>
                        <td>{inv.role}</td>
                        <td><span className={statusClass(inv.status)}>{inv.status}</span></td>
                        <td>{inv.invitedBy || '—'}</td>
                        <td>{new Date(inv.expiresAt).toLocaleDateString()}</td>
                        {me?.role === 'Admin' && (
                          <td>
                            {inv.status === 'pending' && (
                              <button
                                className="user-action-btn user-action-btn--danger"
                                onClick={() => handleCancel(inv.id, inv.email)}
                              >
                                Cancel
                              </button>
                            )}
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
              <h2 className="users-modal-title">Send Invitation</h2>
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
                <select className="users-form-input" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                  <option value="Admin">Admin</option>
                  <option value="Manager">Manager</option>
                  <option value="Viewer">Viewer</option>
                </select>
              </div>
              {inviteErr && <p style={{ color: '#DC2626', fontSize: '0.85rem', margin: 0 }}>{inviteErr}</p>}
              <div className="users-modal-footer">
                <button type="button" className="users-cancel-btn" onClick={() => setInviteOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={sending}>
                  {sending ? 'Sending…' : 'Send Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvitationsPage;
