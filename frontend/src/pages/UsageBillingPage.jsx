/**
 * UsageBillingPage.jsx
 *
 * Usage & Billing page for TenantOS.
 * Reuses the shared Navbar, Sidebar, and PageStatus components and displays
 * static mock subscription details, API usage counter, progress bar,
 * billing summary, and invoice history.
 */

import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import PageStatus from '../components/PageStatus';
import './UsageBillingPage.css';

const SUBSCRIPTION_PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: '$49/mo',
    description: 'Up to 25,000 API requests/mo and 10 team seats',
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$149/mo',
    description: 'Up to 60,000 API requests/mo and 25 team seats',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: '$299/mo',
    description: 'Up to 100,000 API requests/mo, 50 team seats, and custom branding',
  },
];

const API_USAGE = {
  used: 72450,
  limit: 100000,
  storageUsed: '18.4 GB / 50 GB',
  activeSeats: '42 / 50 seats',
  webhookEvents: '14,280 delivered',
};

const SUMMARY_CARDS = [
  {
    id: 'current-plan',
    label: 'Current Plan',
    value: 'Enterprise',
    meta: '$299 / month',
  },
  {
    id: 'api-requests',
    label: 'API Requests Used',
    value: '72,450',
    meta: 'of 100,000 monthly limit',
  },
  {
    id: 'active-seats',
    label: 'Active Team Seats',
    value: '42 / 50',
    meta: '8 seats remaining',
  },
  {
    id: 'next-billing',
    label: 'Next Billing Date',
    value: 'Jan 01, 2027',
    meta: 'Auto-renew enabled',
  },
];

const INVOICE_HISTORY = [
  {
    id: 'INV-2026-12',
    date: 'Dec 01, 2026',
    description: 'Enterprise Plan – Monthly Subscription',
    amount: '$299.00',
    status: 'Paid',
  },
  {
    id: 'INV-2026-11',
    date: 'Nov 01, 2026',
    description: 'Enterprise Plan – Monthly Subscription',
    amount: '$299.00',
    status: 'Paid',
  },
  {
    id: 'INV-2026-10',
    date: 'Oct 01, 2026',
    description: 'Enterprise Plan – Monthly Subscription',
    amount: '$299.00',
    status: 'Paid',
  },
  {
    id: 'INV-2026-09',
    date: 'Sep 01, 2026',
    description: 'Pro Plan + Additional API Add-on',
    amount: '$189.00',
    status: 'Pending',
  },
];

const getInvoiceStatusClass = (status) => {
  switch ((status || '').toLowerCase()) {
    case 'paid':
      return 'invoice-status-badge invoice-status-badge--paid';
    case 'pending':
      return 'invoice-status-badge invoice-status-badge--pending';
    case 'failed':
      return 'invoice-status-badge invoice-status-badge--failed';
    default:
      return 'invoice-status-badge';
  }
};

const UsageBillingPage = () => {
  // Local UI-preview state to test loading & error states without a backend
  const [uiStatus, setUiStatus] = useState('ready');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('enterprise');

  const usagePercentage = Math.min(
    100,
    Math.round((API_USAGE.used / API_USAGE.limit) * 1000) / 10
  );
  const remainingRequests = API_USAGE.limit - API_USAGE.used;

  // Close upgrade modal when pressing Escape
  useEffect(() => {
    if (!isUpgradeModalOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsUpgradeModalOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isUpgradeModalOpen]);

  const handleConfirmPlan = () => {
    const chosenPlan = SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlanId);
    setNoticeMessage(
      `Preview only: Selected "${chosenPlan?.name}" (${chosenPlan?.price}). Subscription changes are not connected to billing yet.`
    );
    setIsUpgradeModalOpen(false);
  };

  return (
    <div className="billing-page-shell">
      {/* Top Navigation Bar */}
      <Navbar
        workspaceName="Acme Technologies"
        username="Alex Rivera"
        role="Tenant Admin"
        notificationCount={2}
      />

      {/* Left Sidebar + Main Content */}
      <div className="billing-page-body">
        <Sidebar
          activeItem="billing"
          onItemClick={(itemId) => {
            if (itemId !== 'billing') {
              setNoticeMessage(
                `Preview only: Sidebar navigation to "${itemId}" will be connected when App.jsx routing is integrated.`
              );
            }
          }}
        />

        <main className="billing-page-main">
          {/* Page Header */}
          <header className="billing-page-header">
            <div>
              <h1 className="billing-page-title">Usage &amp; Billing</h1>
              <p className="billing-page-subtitle">
                Monitor monthly API usage, manage your subscription plan, and review invoices.
              </p>
            </div>

            <div className="billing-header-actions">
              <button
                type="button"
                className="billing-secondary-btn"
                onClick={() =>
                  setNoticeMessage(
                    'Preview only: Billing portal management will connect to Stripe in Week 4.'
                  )
                }
              >
                Manage Subscription
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setIsUpgradeModalOpen(true)}
              >
                Upgrade Plan
              </button>
            </div>
          </header>

          {/* Dismissible Preview Notice */}
          {noticeMessage && (
            <div className="billing-notice-banner" role="status">
              <span>{noticeMessage}</span>
              <button
                type="button"
                className="billing-notice-close"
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
                  ? 'Loading usage metrics and billing history…'
                  : 'Unable to load usage and billing details. Please try again.'
              }
              onRetry={() => setUiStatus('ready')}
            />
          ) : (
            <>
              {/* Summary KPI Cards */}
              <section className="billing-summary-grid" aria-label="Usage and billing summary">
                {SUMMARY_CARDS.map((card) => (
                  <article key={card.id} className="billing-summary-card">
                    <span className="billing-summary-label">{card.label}</span>
                    <span className="billing-summary-value">{card.value}</span>
                    <span className="billing-summary-meta">{card.meta}</span>
                  </article>
                ))}
              </section>

              {/* Current Subscription Plan & API Usage Counter */}
              <div className="billing-top-grid">
                {/* Current Subscription Plan Card */}
                <section className="billing-panel" aria-label="Current subscription plan">
                  <div className="billing-panel-header">
                    <h2 className="billing-panel-title">Subscription Plan</h2>
                    <span className="billing-panel-badge">Active</span>
                  </div>

                  <div className="billing-panel-body">
                    <div>
                      <div className="plan-highlight">
                        <span className="plan-name">Enterprise Plan</span>
                        <span className="plan-price">
                          $299 <span>/ month</span>
                        </span>
                      </div>
                    </div>

                    <div className="billing-details-list">
                      <div className="billing-detail-item">
                        <span className="billing-detail-label">Billing Cycle</span>
                        <span className="billing-detail-value">Monthly</span>
                      </div>
                      <div className="billing-detail-item">
                        <span className="billing-detail-label">Next Billing Date</span>
                        <span className="billing-detail-value">Jan 01, 2027</span>
                      </div>
                      <div className="billing-detail-item">
                        <span className="billing-detail-label">Payment Method</span>
                        <span className="billing-detail-value">Visa •••• 4242</span>
                      </div>
                      <div className="billing-detail-item">
                        <span className="billing-detail-label">Billing Email</span>
                        <span className="billing-detail-value">billing@acmetech.io</span>
                      </div>
                    </div>

                    <div className="plan-card-actions">
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => setIsUpgradeModalOpen(true)}
                      >
                        Change Plan
                      </button>
                      <button
                        type="button"
                        className="billing-secondary-btn"
                        onClick={() =>
                          setNoticeMessage(
                            'Preview only: Payment method updates are simulated in static UI mode.'
                          )
                        }
                      >
                        Update Payment Method
                      </button>
                    </div>
                  </div>
                </section>

                {/* API Usage Counter Card */}
                <section className="billing-panel" aria-label="API usage counter">
                  <div className="billing-panel-header">
                    <h2 className="billing-panel-title">Monthly API Usage</h2>
                    <span className="billing-panel-badge">{usagePercentage}% used</span>
                  </div>

                  <div className="billing-panel-body">
                    <div>
                      <div className="usage-counter-row">
                        <span className="usage-counter-main">
                          {API_USAGE.used.toLocaleString()} requests
                        </span>
                        <span className="usage-counter-limit">
                          Limit: {API_USAGE.limit.toLocaleString()}
                        </span>
                      </div>

                      <div
                        className="usage-progress-track"
                        role="progressbar"
                        aria-valuenow={usagePercentage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Monthly API request usage"
                      >
                        <div
                          className="usage-progress-fill"
                          style={{ width: `${usagePercentage}%` }}
                        />
                      </div>

                      <div className="usage-progress-meta">
                        <span>{remainingRequests.toLocaleString()} requests remaining</span>
                        <span>Resets Jan 01, 2027</span>
                      </div>
                    </div>

                    <div className="usage-breakdown-list">
                      <div className="usage-breakdown-row">
                        <span className="usage-breakdown-label">Workspace Storage</span>
                        <span className="usage-breakdown-value">{API_USAGE.storageUsed}</span>
                      </div>
                      <div className="usage-breakdown-row">
                        <span className="usage-breakdown-label">Team Seats Allocated</span>
                        <span className="usage-breakdown-value">{API_USAGE.activeSeats}</span>
                      </div>
                      <div className="usage-breakdown-row">
                        <span className="usage-breakdown-label">Webhook Events</span>
                        <span className="usage-breakdown-value">{API_USAGE.webhookEvents}</span>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              {/* Invoice History Table */}
              <section className="billing-panel" aria-label="Invoice history">
                <div className="billing-panel-header">
                  <h2 className="billing-panel-title">Invoice History</h2>
                  <span className="billing-panel-badge">
                    {INVOICE_HISTORY.length} invoices
                  </span>
                </div>

                <div className="billing-table-responsive">
                  <table className="invoice-table">
                    <thead>
                      <tr>
                        <th scope="col">Invoice ID</th>
                        <th scope="col">Date</th>
                        <th scope="col">Description</th>
                        <th scope="col">Amount</th>
                        <th scope="col">Status</th>
                        <th scope="col">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {INVOICE_HISTORY.map((invoice) => (
                        <tr key={invoice.id}>
                          <td className="invoice-id-cell">{invoice.id}</td>
                          <td>{invoice.date}</td>
                          <td>{invoice.description}</td>
                          <td>{invoice.amount}</td>
                          <td>
                            <span className={getInvoiceStatusClass(invoice.status)}>
                              {invoice.status}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="invoice-download-btn"
                              onClick={() =>
                                setNoticeMessage(
                                  `Preview only: Download requested for ${invoice.id}.`
                                )
                              }
                            >
                              Download
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {/* Upgrade / Change Plan Modal (Frontend-Only Placeholder) */}
      {isUpgradeModalOpen && (
        <div
          className="billing-modal-backdrop"
          onClick={() => setIsUpgradeModalOpen(false)}
          role="presentation"
        >
          <div
            className="billing-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="upgrade-plan-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="billing-modal-header">
              <h2 id="upgrade-plan-modal-title" className="billing-modal-title">
                Select Subscription Plan
              </h2>
              <button
                type="button"
                className="billing-modal-close"
                aria-label="Close plan modal"
                onClick={() => setIsUpgradeModalOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="billing-modal-body">
              {SUBSCRIPTION_PLANS.map((plan) => {
                const isSelected = plan.id === selectedPlanId;

                return (
                  <button
                    key={plan.id}
                    type="button"
                    className={`plan-option-card ${
                      isSelected ? 'plan-option-card--selected' : ''
                    }`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedPlanId(plan.id)}
                  >
                    <div>
                      <div className="plan-option-name">{plan.name}</div>
                      <div className="plan-option-desc">{plan.description}</div>
                    </div>
                    <span className="plan-option-price">{plan.price}</span>
                  </button>
                );
              })}
            </div>

            <div className="billing-modal-footer">
              <button
                type="button"
                className="billing-secondary-btn"
                onClick={() => setIsUpgradeModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleConfirmPlan}
              >
                Confirm Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsageBillingPage;
