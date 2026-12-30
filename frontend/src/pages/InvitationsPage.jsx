/**
 * InvitationsPage.jsx
 *
 * Invitations page for TenantOS.
 * Reuses the shared Navbar, Sidebar, and PageStatus components and displays
 * static mock invitation records, summary cards, table actions, and a
 * frontend-only Invite User modal.
 */

import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import PageStatus from '../components/PageStatus';
import './InvitationsPage.css';

const PLACEHOLDER_INVITATIONS = [
  {
    id: 1,
    name: 'Daniel Kim',
    email: 'daniel.kim@acmetech.io',
    role: 'Member',
    status: 'Pending',
    sentDate: 'Dec 23, 2026',
    expiryDate: 'Dec 24, 2026',
  },
  {
    id: 2,
    name: 'Hannah Chen',
    email: 'hannah.chen@acmetech.io',
    role: 'Manager',
    status: 'Pending',
    sentDate: 'Dec 22, 2026',
    expiryDate: 'Dec 23, 2026',
  },
  {
    id: 3,
    name: 'Sofia Morales',
    email: 'sofia.morales@acmetech.io',
    role: 'Member',
    status: 'Accepted',
    sentDate: 'Dec 15, 2026',
    expiryDate: 'Dec 16, 2026',
  },
  {
    id: 4,
    name: 'Maya Patel',
    email: 'maya.patel@acmetech.io',
    role: 'Tenant Admin',
    status: 'Accepted',
    sentDate: 'Dec 10, 2026',
    expiryDate: 'Dec 11, 2026',
  },
  {
    id: 5,
    name: 'Liam O’Connor',
    email: 'liam.oconnor@acmetech.io',
    role: 'Viewer',
    status: 'Expired',
    sentDate: 'Dec 04, 2026',
    expiryDate: 'Dec 05, 2026',
  },
];

const getStatusClassName = (status) => {
  switch ((status || '').toLowerCase()) {
    case 'pending':
      return 'invite-status-badge invite-status-badge--pending';
    case 'accepted':
      return 'invite-status-badge invite-status-badge--accepted';
    case 'expired':
      return 'invite-status-badge invite-status-badge--expired';
    default:
      return 'invite-status-badge';
  }
};

const formatInviteDate = (date) =>
  date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });

const getInviteWindowDates = () => {
  const now = new Date();
  const expiry = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  return {
    sentDate: formatInviteDate(now),
    expiryDate: formatInviteDate(expiry),
  };
};

const InvitationsPage = () => {
  // Local UI-preview state to test loading & error states without a backend
  const [uiStatus, setUiStatus] = useState('ready');
  const [invitations, setInvitations] = useState(PLACEHOLDER_INVITATIONS);
  const [statusFilter, setStatusFilter] = useState('All');
  const [noticeMessage, setNoticeMessage] = useState('');

  // Invite modal state
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Member');
  const [formErrors, setFormErrors] = useState({});

  const resetInviteForm = () => {
    setInviteName('');
    setInviteEmail('');
    setInviteRole('Member');
    setFormErrors({});
  };

  const handleCloseInviteModal = () => {
    setIsInviteOpen(false);
    resetInviteForm();
  };

  // Close Invite modal when pressing Escape
  useEffect(() => {
    if (!isInviteOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        handleCloseInviteModal();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isInviteOpen]);

  // Summary card counts derived from local invitation state
  const totalCount = invitations.length;
  const pendingCount = invitations.filter((i) => i.status === 'Pending').length;
  const acceptedCount = invitations.filter((i) => i.status === 'Accepted').length;
  const expiredCount = invitations.filter((i) => i.status === 'Expired').length;

  const summaryCards = [
    {
      id: 'total-invitations',
      label: 'Total Invitations',
      value: totalCount,
      meta: 'All workspace invites',
    },
    {
      id: 'pending-invitations',
      label: 'Pending Invitations',
      value: pendingCount,
      meta: '24-hour active window',
    },
    {
      id: 'accepted-invitations',
      label: 'Accepted Invitations',
      value: acceptedCount,
      meta: 'Joined workspace',
    },
    {
      id: 'expired-invitations',
      label: 'Expired Invitations',
      value: expiredCount,
      meta: 'Needs resend',
    },
  ];

  const filteredInvitations = invitations.filter(
    (invite) => statusFilter === 'All' || invite.status === statusFilter
  );

  const validateInviteForm = () => {
    const errors = {};
    const trimmedName = inviteName.trim();
    const trimmedEmail = inviteEmail.trim();

    if (!trimmedName) {
      errors.name = 'Please enter a full name.';
    }

    if (!trimmedEmail) {
      errors.email = 'Please enter an email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!inviteRole) {
      errors.role = 'Please select a role.';
    }

    return errors;
  };

  const handleInviteSubmit = (event) => {
    event.preventDefault();
    const errors = validateInviteForm();

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const trimmedName = inviteName.trim();
    const trimmedEmail = inviteEmail.trim();
    const { sentDate, expiryDate } = getInviteWindowDates();

    const newInvitation = {
      id: Date.now(),
      name: trimmedName,
      email: trimmedEmail,
      role: inviteRole,
      status: 'Pending',
      sentDate,
      expiryDate,
    };

    setInvitations((prev) => [newInvitation, ...prev]);
    setNoticeMessage(
      `Preview only: Added local invitation for ${trimmedName} (${trimmedEmail}, ${inviteRole}). No backend email was sent.`
    );
    handleCloseInviteModal();
  };

  const handleResend = (invite) => {
    const { sentDate, expiryDate } = getInviteWindowDates();

    setInvitations((prev) =>
      prev.map((item) =>
        item.id === invite.id
          ? { ...item, status: 'Pending', sentDate, expiryDate }
          : item
      )
    );
    setNoticeMessage(
      `Preview only: Updated local invitation dates for ${invite.email} (expires ${expiryDate}). No backend email was sent.`
    );
  };

  const handleRevoke = (invite) => {
    setInvitations((prev) => prev.filter((item) => item.id !== invite.id));
    setNoticeMessage(
      `Preview only: Removed ${invite.name} (${invite.email}) from the local invitation list.`
    );
  };

  const handleCopyLink = (invite) => {
    setNoticeMessage(
      `Preview only: Sample invite link preview for ${invite.email} (https://acme.tenantos.com/invite/preview-${invite.id}). Real invite links require the backend invitation API.`
    );
  };

  return (
    <div className="invites-page-shell">
      {/* Top Navigation Bar */}
      <Navbar
        workspaceName="Acme Technologies"
        username="Alex Rivera"
        role="Tenant Admin"
        notificationCount={2}
      />

      {/* Left Sidebar + Main Content */}
      <div className="invites-page-body">
        <Sidebar
          activeItem="invitations"
          onItemClick={(itemId) => {
            if (itemId !== 'invitations') {
              setNoticeMessage(
                `Preview only: Sidebar navigation to "${itemId}" will be connected when App.jsx routing is integrated.`
              );
            }
          }}
        />

        <main className="invites-page-main">
          {/* Page Header */}
          <header className="invites-page-header">
            <div>
              <h1 className="invites-page-title">Invitations</h1>
              <p className="invites-page-subtitle">
                Invite new team members, track 24-hour invite links, and manage pending requests.
              </p>
            </div>

            <button
              type="button"
              className="btn-primary invites-create-btn"
              onClick={() => {
                resetInviteForm();
                setIsInviteOpen(true);
              }}
            >
              + Invite User
            </button>
          </header>

          {/* Dismissible Preview Notice */}
          {noticeMessage && (
            <div className="invites-notice-banner" role="status">
              <span>{noticeMessage}</span>
              <button
                type="button"
                className="invites-notice-close"
                aria-label="Dismiss notification"
                onClick={() => setNoticeMessage('')}
              >
                ×
              </button>
            </div>
          )}

          {/* Local UI Preview State Switcher (for testing loading/error states) */}
          <div className="page-status-preview-bar" role="group" aria-label="Preview UI state">
            <span className="page-status-preview-label">UI State:</span>
            {['ready', 'loading', 'error'].map((stateOption) => (
              <button
                key={stateOption}
                type="button"
                className={`page-status-preview-btn ${
                  uiStatus === stateOption ? 'page-status-preview-btn--active' : ''
                }`}
                aria-pressed={uiStatus === stateOption}
                onClick={() => setUiStatus(stateOption)}
              >
                {stateOption.charAt(0).toUpperCase() + stateOption.slice(1)}
              </button>
            ))}
          </div>

          {uiStatus !== 'ready' ? (
            <PageStatus
              status={uiStatus}
              message={
                uiStatus === 'loading'
                  ? 'Loading workspace invitations…'
                  : 'Unable to load workspace invitations. Please try again.'
              }
              onRetry={() => setUiStatus('ready')}
            />
          ) : (
            <>
              {/* Invitation Summary Cards */}
              <section className="invites-summary-grid" aria-label="Invitation summary metrics">
                {summaryCards.map((card) => (
                  <article key={card.id} className="invites-summary-card">
                    <span className="invites-summary-label">{card.label}</span>
                    <span className="invites-summary-value">{card.value}</span>
                    <span className="invites-summary-meta">{card.meta}</span>
                  </article>
                ))}
              </section>

              {/* Invitations Table */}
              <section className="invites-panel" aria-label="Workspace invitations">
                <div className="invites-panel-header">
                  <div className="invites-panel-title-group">
                    <h2 className="invites-panel-title">Sent Invitations</h2>
                    <span className="invites-panel-badge">
                      {filteredInvitations.length} of {totalCount}
                    </span>
                  </div>

                  <select
                    className="invites-filter-select"
                    aria-label="Filter invitations by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Accepted">Accepted</option>
                    <option value="Expired">Expired</option>
                  </select>
                </div>

                <div className="invites-table-responsive">
                  <table className="invites-table">
                    <thead>
                      <tr>
                        <th scope="col">Name</th>
                        <th scope="col">Email</th>
                        <th scope="col">Assigned Role</th>
                        <th scope="col">Status</th>
                        <th scope="col">Sent Date</th>
                        <th scope="col">Expiry Date</th>
                        <th scope="col">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInvitations.length > 0 ? (
                        filteredInvitations.map((invite) => (
                          <tr key={invite.id}>
                            <td className="invite-name-cell">{invite.name}</td>
                            <td className="invite-email-cell">{invite.email}</td>
                            <td>{invite.role}</td>
                            <td>
                              <span className={getStatusClassName(invite.status)}>
                                {invite.status}
                              </span>
                            </td>
                            <td>{invite.sentDate}</td>
                            <td>{invite.expiryDate}</td>
                            <td>
                              <div className="invites-actions-cell">
                                {invite.status === 'Pending' && (
                                  <>
                                    <button
                                      type="button"
                                      className="invite-action-btn"
                                      onClick={() => handleResend(invite)}
                                    >
                                      Resend
                                    </button>
                                    <button
                                      type="button"
                                      className="invite-action-btn"
                                      onClick={() => handleCopyLink(invite)}
                                    >
                                      Copy Link
                                    </button>
                                    <button
                                      type="button"
                                      className="invite-action-btn invite-action-btn--danger"
                                      onClick={() => handleRevoke(invite)}
                                    >
                                      Revoke
                                    </button>
                                  </>
                                )}

                                {invite.status === 'Expired' && (
                                  <>
                                    <button
                                      type="button"
                                      className="invite-action-btn"
                                      onClick={() => handleResend(invite)}
                                    >
                                      Resend
                                    </button>
                                    <button
                                      type="button"
                                      className="invite-action-btn invite-action-btn--danger"
                                      onClick={() => handleRevoke(invite)}
                                    >
                                      Revoke
                                    </button>
                                  </>
                                )}

                                {invite.status === 'Accepted' && (
                                  <span className="invite-action-muted">
                                    Joined workspace
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="invites-empty-cell">
                            No invitations match the selected status.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {/* Invite User Modal (Frontend-Only Placeholder) */}
      {isInviteOpen && (
        <div
          className="invites-modal-backdrop"
          onClick={handleCloseInviteModal}
          role="presentation"
        >
          <div
            className="invites-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-user-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="invites-modal-header">
              <h2 id="invite-user-modal-title" className="invites-modal-title">
                Invite User
              </h2>
              <button
                type="button"
                className="invites-modal-close"
                aria-label="Close invite modal"
                onClick={handleCloseInviteModal}
              >
                ×
              </button>
            </div>

            <form className="invites-modal-form" onSubmit={handleInviteSubmit} noValidate>
              <div className="invites-form-field">
                <label htmlFor="invite-full-name" className="invites-form-label">
                  Full Name
                </label>
                <input
                  id="invite-full-name"
                  type="text"
                  className="invites-form-input"
                  placeholder="e.g. Jordan Lee"
                  value={inviteName}
                  onChange={(e) => {
                    setInviteName(e.target.value);
                    if (formErrors.name) {
                      setFormErrors((prev) => ({ ...prev, name: '' }));
                    }
                  }}
                />
                {formErrors.name && (
                  <span className="invites-form-error">{formErrors.name}</span>
                )}
              </div>

              <div className="invites-form-field">
                <label htmlFor="invite-email-address" className="invites-form-label">
                  Email Address
                </label>
                <input
                  id="invite-email-address"
                  type="email"
                  className="invites-form-input"
                  placeholder="e.g. jordan.lee@acmetech.io"
                  value={inviteEmail}
                  onChange={(e) => {
                    setInviteEmail(e.target.value);
                    if (formErrors.email) {
                      setFormErrors((prev) => ({ ...prev, email: '' }));
                    }
                  }}
                />
                {formErrors.email && (
                  <span className="invites-form-error">{formErrors.email}</span>
                )}
              </div>

              <div className="invites-form-field">
                <label htmlFor="invite-assigned-role" className="invites-form-label">
                  Role
                </label>
                <select
                  id="invite-assigned-role"
                  className="invites-form-input"
                  value={inviteRole}
                  onChange={(e) => {
                    setInviteRole(e.target.value);
                    if (formErrors.role) {
                      setFormErrors((prev) => ({ ...prev, role: '' }));
                    }
                  }}
                >
                  <option value="Tenant Admin">Tenant Admin</option>
                  <option value="Manager">Manager</option>
                  <option value="Member">Member</option>
                  <option value="Viewer">Viewer</option>
                </select>
                {formErrors.role && (
                  <span className="invites-form-error">{formErrors.role}</span>
                )}
              </div>

              <div className="invites-modal-footer">
                <button
                  type="button"
                  className="invites-cancel-btn"
                  onClick={handleCloseInviteModal}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Send Invitation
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
