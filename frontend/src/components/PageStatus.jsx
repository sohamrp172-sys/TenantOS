/**
 * PageStatus.jsx
 *
 * Reusable loading spinner and error message component for TenantOS pages.
 * Renders inside a page's main content area so Navbar and Sidebar stay visible.
 *
 * Props:
 *   status     ('loading' | 'error') – Current status to display
 *   message    (string)              – Optional custom loading or error message
 *   onRetry    (function)            – Optional callback for the "Try Again" button
 *   retryLabel (string)              – Optional button label (default: "Try Again")
 */

import './PageStatus.css';

const PageStatus = ({
  status,
  message,
  onRetry,
  retryLabel = 'Try Again',
}) => {
  if (status === 'loading') {
    return (
      <div
        className="page-status page-status--loading"
        role="status"
        aria-live="polite"
      >
        <div className="page-status-spinner" aria-hidden="true" />
        <p className="page-status-message">
          {message || 'Loading data…'}
        </p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="page-status page-status--error" role="alert">
        <div className="page-status-icon" aria-hidden="true">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <p className="page-status-message">
          {message || 'Something went wrong while loading this page.'}
        </p>
        {onRetry && (
          <button
            type="button"
            className="page-status-retry-btn"
            onClick={onRetry}
          >
            {retryLabel}
          </button>
        )}
      </div>
    );
  }

  return null;
};

export default PageStatus;
