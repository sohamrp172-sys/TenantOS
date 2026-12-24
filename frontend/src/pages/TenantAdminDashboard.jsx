/**
 * TenantAdminDashboard.jsx
 *
 * Tenant Admin Dashboard page for TenantOS.
 * Reuses the shared Navbar and Sidebar components and displays
 * placeholder workspace metrics, team members, and recent activity.
 */

import { useState } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import PageStatus from '../components/PageStatus';
import './TenantAdminDashboard.css';

const SUMMARY_CARDS = [
  {
    id: 'team-members',
    label: 'Team Members',
    value: '42',
    meta: '+4 added this month',
  },
  {
    id: 'active-users',
    label: 'Active Users',
    value: '38',
    meta: '90.5% active rate',
  },
  {
    id: 'roles-configured',
    label: 'Roles Configured',
    value: '4',
    meta: 'Admin, Manager, Member, Viewer',
  },
  {
    id: 'current-plan',
    label: 'Current Plan',
    value: 'Enterprise',
    meta: '72% storage used',
  },
];

const TEAM_MEMBERS = [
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
];

const RECENT_WORKSPACE_ACTIVITIES = [
  {
    id: 1,
    description: 'Daniel Kim was invited to the workspace as a Member.',
    time: '18 minutes ago',
  },
  {
    id: 2,
    description: 'Maya Patel updated permissions for the Manager role.',
    time: '2 hours ago',
  },
  {
    id: 3,
    description: 'Monthly Enterprise invoice for June was paid successfully.',
    time: 'Yesterday at 3:15 PM',
  },
  {
    id: 4,
    description: 'Liam O’Connor account status changed to Inactive.',
    time: '2 days ago',
  },
];

const getStatusClassName = (status) => {
  switch (status.toLowerCase()) {
    case 'active':
      return 'member-status-badge member-status-badge--active';
    case 'invited':
      return 'member-status-badge member-status-badge--invited';
    case 'inactive':
      return 'member-status-badge member-status-badge--inactive';
    default:
      return 'member-status-badge';
  }
};

const TenantAdminDashboard = () => {
  const [activeItem, setActiveItem] = useState('dashboard');
  // Local UI-preview state to test loading & error states without a backend
  const [uiStatus, setUiStatus] = useState('ready');

  return (
    <div className="tenant-dashboard-shell">
      {/* Top Navigation Bar */}
      <Navbar
        workspaceName="Acme Technologies"
        username="Alex Rivera"
        role="Tenant Admin"
        notificationCount={2}
      />

      {/* Left Sidebar + Main Dashboard Content */}
      <div className="tenant-dashboard-body">
        <Sidebar
          activeItem={activeItem}
          onItemClick={(itemId) => setActiveItem(itemId)}
        />

        <main className="tenant-dashboard-main">
          {/* Page Header */}
          <header className="tenant-dashboard-header">
            <h1 className="tenant-dashboard-title">Tenant Admin Dashboard</h1>
            <p className="tenant-dashboard-subtitle">
              Manage your workspace team members, roles, plan usage, and recent activity.
            </p>
          </header>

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
                  ? 'Loading workspace metrics and team overview…'
                  : 'Unable to load Tenant Admin dashboard data. Please try again.'
              }
              onRetry={() => setUiStatus('ready')}
            />
          ) : (
            <>
              {/* Summary KPI Cards */}
          <section className="tenant-summary-grid" aria-label="Workspace summary metrics">
            {SUMMARY_CARDS.map((card) => (
              <article key={card.id} className="tenant-summary-card">
                <span className="tenant-summary-label">{card.label}</span>
                <span className="tenant-summary-value">{card.value}</span>
                <span className="tenant-summary-meta">{card.meta}</span>
              </article>
            ))}
          </section>

          {/* Team Members Overview & Recent Workspace Activity */}
          <div className="tenant-content-grid">
            {/* Team Members Overview Table */}
            <section className="tenant-panel" aria-label="Team members overview">
              <div className="tenant-panel-header">
                <h2 className="tenant-panel-title">Team Members Overview</h2>
                <span className="tenant-panel-badge">
                  {TEAM_MEMBERS.length} shown
                </span>
              </div>

              <div className="tenant-table-responsive">
                <table className="team-table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Email</th>
                      <th scope="col">Role</th>
                      <th scope="col">Status</th>
                      <th scope="col">Joined Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TEAM_MEMBERS.map((member) => (
                      <tr key={member.id}>
                        <td className="member-name-cell">{member.name}</td>
                        <td className="member-email-cell">{member.email}</td>
                        <td>{member.role}</td>
                        <td>
                          <span className={getStatusClassName(member.status)}>
                            {member.status}
                          </span>
                        </td>
                        <td>{member.joinedDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Recent Workspace Activity */}
            <section className="tenant-panel" aria-label="Recent workspace activity">
              <div className="tenant-panel-header">
                <h2 className="tenant-panel-title">Recent Workspace Activity</h2>
              </div>

              <ul className="workspace-activity-list">
                {RECENT_WORKSPACE_ACTIVITIES.map((activity) => (
                  <li key={activity.id} className="workspace-activity-item">
                    <span className="workspace-activity-dot" aria-hidden="true" />
                    <div className="workspace-activity-content">
                      <p className="workspace-activity-text">{activity.description}</p>
                      <span className="workspace-activity-time">{activity.time}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default TenantAdminDashboard;
