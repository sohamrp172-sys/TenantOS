/**
 * UserManagementPage.jsx
 *
 * User Management page for TenantOS.
 * Reuses the shared Navbar and Sidebar components and provides
 * search, status filtering, a responsive users table, and a
 * frontend-only Invite User modal using placeholder data.
 */

import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import PageStatus from '../components/PageStatus';
import './UserManagementPage.css';

const PLACEHOLDER_USERS = [
  {
    id: 1,
    name: 'Alex Rivera',
    email: 'alex.rivera@acmetech.io',
    role: 'Tenant Admin',
    status: 'Active',
    joinedDate: 'Jan 14, 2026',
  },
  {
    id: 2,
    name: 'Maya Patel',
    email: 'maya.patel@acmetech.io',
    role: 'Manager',
    status: 'Active',
    joinedDate: 'Feb 08, 2026',
  },
  {
    id: 3,
    name: 'Daniel Kim',
    email: 'daniel.kim@acmetech.io',
    role: 'Member',
    status: 'Invited',
    joinedDate: 'Mar 21, 2026',
  },
  {
    id: 4,
    name: 'Sofia Morales',
    email: 'sofia.morales@acmetech.io',
    role: 'Member',
    status: 'Active',
    joinedDate: 'Apr 03, 2026',
  },
  {
    id: 5,
    name: 'Liam O’Connor',
    email: 'liam.oconnor@acmetech.io',
    role: 'Viewer',
    status: 'Inactive',
    joinedDate: 'May 11, 2026',
  },
  {
    id: 6,
    name: 'Hannah Chen',
    email: 'hannah.chen@acmetech.io',
    role: 'Member',
    status: 'Invited',
    joinedDate: 'Jun 02, 2026',
  },
];

const getStatusClassName = (status) => {
  switch ((status || '').toLowerCase()) {
    case 'active':
      return 'user-status-badge user-status-badge--active';
    case 'invited':
      return 'user-status-badge user-status-badge--invited';
    case 'inactive':
      return 'user-status-badge user-status-badge--inactive';
    default:
      return 'user-status-badge';
  }
};

const UserManagementPage = () => {
  const [activeItem, setActiveItem] = useState('users');
  // Local UI-preview state to test loading & error states without a backend
  const [uiStatus, setUiStatus] = useState('ready');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [noticeMessage, setNoticeMessage] = useState('');

  // Invite modal state
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Member');
  const [formErrors, setFormErrors] = useState({});

  // Allow closing the Invite modal with the Escape key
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

  // Summary card counts derived from placeholder data
  const totalUsersCount = PLACEHOLDER_USERS.length;
  const activeUsersCount = PLACEHOLDER_USERS.filter((u) => u.status === 'Active').length;
  const pendingInvitesCount = PLACEHOLDER_USERS.filter((u) => u.status === 'Invited').length;
  const inactiveUsersCount = PLACEHOLDER_USERS.filter((u) => u.status === 'Inactive').length;

  const summaryCards = [
    {
      id: 'total-users',
      label: 'Total Users',
      value: totalUsersCount,
      meta: 'All workspace accounts',
    },
    {
      id: 'active-users',
      label: 'Active Users',
      value: activeUsersCount,
      meta: 'Currently active',
    },
    {
      id: 'pending-invites',
      label: 'Pending Invites',
      value: pendingInvitesCount,
      meta: 'Awaiting acceptance',
    },
    {
      id: 'inactive-users',
      label: 'Inactive Users',
      value: inactiveUsersCount,
      meta: 'Deactivated accounts',
    },
  ];

  // Filter users by search query (name or email) and status dropdown
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredUsers = PLACEHOLDER_USERS.filter((user) => {
    const matchesSearch =
      !normalizedQuery ||
      user.name.toLowerCase().includes(normalizedQuery) ||
      user.email.toLowerCase().includes(normalizedQuery);

    const matchesStatus =
      statusFilter === 'All' || user.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const resetInviteForm = () => {
    setInviteName('');
    setInviteEmail('');
    setInviteRole('Member');
    setFormErrors({});
  };

  const handleOpenInviteModal = () => {
    resetInviteForm();
    setIsInviteOpen(true);
  };

  const handleCloseInviteModal = () => {
    setIsInviteOpen(false);
    resetInviteForm();
  };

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

    // Frontend-only placeholder: do not send an invitation or mutate data
    setNoticeMessage(
      `Preview only: Invitation form validated for ${inviteName.trim()} (${inviteEmail.trim()}, ${inviteRole}). No invitation was sent.`
    );
    handleCloseInviteModal();
  };

  const handlePlaceholderAction = (actionLabel, user) => {
    setNoticeMessage(
      `Preview only: "${actionLabel}" clicked for ${user.name}. No user data was modified.`
    );
  };

  return (
    <div className="users-page-shell">
      {/* Top Navigation Bar */}
      <Navbar
        workspaceName="Acme Technologies"
        username="Alex Rivera"
        role="Tenant Admin"
        notificationCount={2}
      />

      {/* Left Sidebar + Main Content */}
      <div className="users-page-body">
        <Sidebar
          activeItem={activeItem}
          onItemClick={(itemId) => setActiveItem(itemId)}
        />

        <main className="users-page-main">
          {/* Page Header */}
          <header className="users-page-header">
            <div>
              <h1 className="users-page-title">User Management</h1>
              <p className="users-page-subtitle">
                View workspace members, filter by status, and manage invitations.
              </p>
            </div>

            <button
              type="button"
              className="btn-primary users-invite-btn"
              onClick={handleOpenInviteModal}
            >
              + Invite User
            </button>
          </header>

          {/* Placeholder Action/Invite Notice Banner */}
          {noticeMessage && (
            <div className="users-notice-banner" role="status">
              <span>{noticeMessage}</span>
              <button
                type="button"
                className="users-notice-close"
                aria-label="Dismiss notice"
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
                  ? 'Loading workspace users…'
                  : 'Unable to load workspace users. Please try again.'
              }
              onRetry={() => setUiStatus('ready')}
            />
          ) : (
            <>
              {/* Summary KPI Cards */}
          <section className="users-summary-grid" aria-label="User summary metrics">
            {summaryCards.map((card) => (
              <article key={card.id} className="users-summary-card">
                <span className="users-summary-label">{card.label}</span>
                <span className="users-summary-value">{card.value}</span>
                <span className="users-summary-meta">{card.meta}</span>
              </article>
            ))}
          </section>

          {/* Users Table Panel */}
          <section className="users-panel" aria-label="Workspace users">
            <div className="users-panel-header">
              <div className="users-panel-title-group">
                <h2 className="users-panel-title">Workspace Users</h2>
                <span className="users-panel-badge">
                  {filteredUsers.length} of {totalUsersCount}
                </span>
              </div>

              <div className="users-toolbar">
                <input
                  type="search"
                  className="users-search-input"
                  placeholder="Search by name or email..."
                  aria-label="Search users by name or email"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />

                <select
                  className="users-filter-select"
                  aria-label="Filter users by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Invited">Invited</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="users-table-responsive">
              <table className="users-table">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Email</th>
                    <th scope="col">Role</th>
                    <th scope="col">Status</th>
                    <th scope="col">Joined Date</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => (
                      <tr key={user.id}>
                        <td className="user-name-cell">{user.name}</td>
                        <td className="user-email-cell">{user.email}</td>
                        <td>{user.role}</td>
                        <td>
                          <span className={getStatusClassName(user.status)}>
                            {user.status}
                          </span>
                        </td>
                        <td>{user.joinedDate}</td>
                        <td>
                          <div className="users-actions-cell">
                            <button
                              type="button"
                              className="user-action-btn"
                              onClick={() => handlePlaceholderAction('Edit Role', user)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="user-action-btn user-action-btn--danger"
                              onClick={() => handlePlaceholderAction('Remove User', user)}
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="users-empty-cell">
                        No users match your current search or status filter.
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
          className="users-modal-backdrop"
          onClick={handleCloseInviteModal}
          role="presentation"
        >
          <div
            className="users-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="users-modal-header">
              <h2 id="invite-modal-title" className="users-modal-title">
                Invite User
              </h2>
              <button
                type="button"
                className="users-modal-close"
                aria-label="Close invite modal"
                onClick={handleCloseInviteModal}
              >
                ×
              </button>
            </div>

            <form className="users-modal-form" onSubmit={handleInviteSubmit} noValidate>
              <div className="users-form-field">
                <label htmlFor="invite-name" className="users-form-label">
                  Name
                </label>
                <input
                  id="invite-name"
                  type="text"
                  className="users-form-input"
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
                  <span className="users-form-error">{formErrors.name}</span>
                )}
              </div>

              <div className="users-form-field">
                <label htmlFor="invite-email" className="users-form-label">
                  Email
                </label>
                <input
                  id="invite-email"
                  type="email"
                  className="users-form-input"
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
                  <span className="users-form-error">{formErrors.email}</span>
                )}
              </div>

              <div className="users-form-field">
                <label htmlFor="invite-role" className="users-form-label">
                  Role
                </label>
                <select
                  id="invite-role"
                  className="users-form-input"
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
                  <span className="users-form-error">{formErrors.role}</span>
                )}
              </div>

              <div className="users-modal-footer">
                <button
                  type="button"
                  className="users-cancel-btn"
                  onClick={handleCloseInviteModal}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Send Invite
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
