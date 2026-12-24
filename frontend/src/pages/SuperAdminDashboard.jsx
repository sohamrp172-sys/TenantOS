/**
 * SuperAdminDashboard.jsx
 *
 * Super Admin Dashboard page for TenantOS.
 * Reuses the shared Navbar and Sidebar components and displays
 * placeholder platform metrics, tenant overview data, and recent activity.
 */

import { useState } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import PageStatus from '../components/PageStatus';
import './SuperAdminDashboard.css';

const SUMMARY_CARDS = [
  {
    id: 'total-tenants',
    label: 'Total Tenants',
    value: '128',
    meta: '+12 this month',
  },
  {
    id: 'active-tenants',
    label: 'Active Tenants',
    value: '114',
    meta: '89.1% active rate',
  },
  {
    id: 'total-users',
    label: 'Total Users',
    value: '4,820',
    meta: '+340 this week',
  },
  {
    id: 'monthly-revenue',
    label: 'Monthly Revenue',
    value: '$24,650',
    meta: '+8.4% vs last month',
  },
];

const TENANTS_DATA = [
  {
    id: 1,
    name: 'Acme Technologies',
    adminEmail: 'admin@acmetech.io',
    status: 'Active',
    createdDate: 'Jan 12, 2026',
  },
  {
    id: 2,
    name: 'Northstar Logistics',
    adminEmail: 'ops@northstar.com',
    status: 'Active',
    createdDate: 'Feb 03, 2026',
  },
  {
    id: 3,
    name: 'BrightLeaf Health',
    adminEmail: 'it@brightleaf.org',
    status: 'Trial',
    createdDate: 'Mar 18, 2026',
  },
  {
    id: 4,
    name: 'Vertex Cloud Labs',
    adminEmail: 'founder@vertexlabs.dev',
    status: 'Active',
    createdDate: 'Apr 07, 2026',
  },
  {
    id: 5,
    name: 'Cobalt Retail Group',
    adminEmail: 'support@cobaltretail.com',
    status: 'Suspended',
    createdDate: 'May 22, 2026',
  },
];

const RECENT_ACTIVITIES = [
  {
    id: 1,
    description: 'New tenant BrightLeaf Health started a 14-day trial.',
    time: '12 minutes ago',
  },
  {
    id: 2,
    description: 'Acme Technologies upgraded to the Enterprise plan.',
    time: '1 hour ago',
  },
  {
    id: 3,
    description: 'Cobalt Retail Group was marked as Suspended due to overdue billing.',
    time: '3 hours ago',
  },
  {
    id: 4,
    description: 'Vertex Cloud Labs added 18 new workspace users.',
    time: 'Yesterday at 4:45 PM',
  },
];

const getStatusClassName = (status) => {
  switch (status.toLowerCase()) {
    case 'active':
      return 'status-badge status-badge--active';
    case 'trial':
      return 'status-badge status-badge--trial';
    case 'suspended':
      return 'status-badge status-badge--suspended';
    default:
      return 'status-badge';
  }
};

const SuperAdminDashboard = () => {
  const [activeItem, setActiveItem] = useState('dashboard');
  // Local UI-preview state to test loading & error states without a backend
  const [uiStatus, setUiStatus] = useState('ready');

  return (
    <div className="dashboard-shell">
      {/* Top Navigation Bar */}
      <Navbar
        workspaceName="TenantOS Platform"
        username="Priya Sharma"
        role="Super Admin"
        notificationCount={4}
      />

      {/* Left Sidebar + Main Dashboard Content */}
      <div className="dashboard-body">
        <Sidebar
          activeItem={activeItem}
          onItemClick={(itemId) => setActiveItem(itemId)}
        />

        <main className="dashboard-main">
          {/* Page Header */}
          <header className="dashboard-header">
            <h1 className="dashboard-title">Super Admin Dashboard</h1>
            <p className="dashboard-subtitle">
              Platform-wide overview of tenants, users, and recent activity.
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
                  ? 'Loading platform overview and tenant metrics…'
                  : 'Unable to load Super Admin metrics. Please try again.'
              }
              onRetry={() => setUiStatus('ready')}
            />
          ) : (
            <>
              {/* Summary KPI Cards */}
          <section className="summary-grid" aria-label="Platform summary metrics">
            {SUMMARY_CARDS.map((card) => (
              <article key={card.id} className="summary-card">
                <span className="summary-card-label">{card.label}</span>
                <span className="summary-card-value">{card.value}</span>
                <span className="summary-card-meta">{card.meta}</span>
              </article>
            ))}
          </section>

          {/* Tenants Overview & Recent Platform Activity */}
          <div className="dashboard-content-grid">
            {/* Tenants Overview Table */}
            <section className="dashboard-panel" aria-label="Tenants overview">
              <div className="dashboard-panel-header">
                <h2 className="dashboard-panel-title">Tenants Overview</h2>
                <span className="dashboard-panel-badge">
                  {TENANTS_DATA.length} shown
                </span>
              </div>

              <div className="table-responsive">
                <table className="tenants-table">
                  <thead>
                    <tr>
                      <th>Tenant Name</th>
                      <th>Admin Email</th>
                      <th>Status</th>
                      <th>Created Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TENANTS_DATA.map((tenant) => (
                      <tr key={tenant.id}>
                        <td className="tenant-name-cell">{tenant.name}</td>
                        <td className="tenant-email-cell">{tenant.adminEmail}</td>
                        <td>
                          <span className={getStatusClassName(tenant.status)}>
                            {tenant.status}
                          </span>
                        </td>
                        <td>{tenant.createdDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Recent Platform Activity */}
            <section className="dashboard-panel" aria-label="Recent platform activity">
              <div className="dashboard-panel-header">
                <h2 className="dashboard-panel-title">Recent Platform Activity</h2>
              </div>

              <ul className="activity-list">
                {RECENT_ACTIVITIES.map((activity) => (
                  <li key={activity.id} className="activity-item">
                    <span className="activity-dot" aria-hidden="true" />
                    <div className="activity-content">
                      <p className="activity-text">{activity.description}</p>
                      <span className="activity-time">{activity.time}</span>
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

export default SuperAdminDashboard;
