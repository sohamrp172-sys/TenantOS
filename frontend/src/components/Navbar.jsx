/**
 * Navbar.jsx
 *
 * Reusable top navigation bar for the TenantOS SaaS dashboard.
 *
 * Props:
 *   workspaceName       (string)   – Current tenant/company workspace name
 *   username            (string)   – Logged-in user's display name
 *   role                (string)   – User's role in the workspace (e.g. "Admin")
 *   avatarUrl           (string)   – Optional profile image URL (falls back to initials)
 *   notificationCount   (number)   – Optional unread notification count
 *   onNotificationClick (function) – Optional click handler for the bell icon
 *   onProfileClick      (function) – Optional click handler when profile is clicked
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

/**
 * Extracts up to two uppercase initials from a full name.
 * Example: "Alex Rivera" -> "AR"
 */
const getInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const Navbar = ({
  workspaceName = 'Acme Corp',
  username = 'Alex Rivera',
  role = 'Admin',
  avatarUrl = '',
  notificationCount = 0,
  onNotificationClick,
  onProfileClick,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Prefer authenticated user details, falling back to props for standalone previews
  const displayName = user?.name || username;
  const displayRole = user?.role || role;

  const handleProfileToggle = () => {
    setIsMenuOpen((prev) => !prev);
    if (onProfileClick) {
      onProfileClick();
    }
  };

  const handleWorkspaceSettings = () => {
    setIsMenuOpen(false);
    navigate('/settings/branding');
  };

  const handleSignOut = () => {
    setIsMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const showAvatarImage = avatarUrl && !imgError;

  return (
    <header className="navbar">
      <div className="navbar-container">
        {/* ── Left: TenantOS Branding & Current Workspace ─────────────────── */}
        <div className="navbar-left">
          <div className="navbar-brand">
            <div className="navbar-logo-mark" aria-hidden="true">
              T
            </div>
            <span className="navbar-brand-text">TenantOS</span>
          </div>

          <span className="navbar-divider" aria-hidden="true" />

          <div className="navbar-workspace" title={workspaceName}>
            <span className="navbar-workspace-dot" aria-hidden="true" />
            <span className="navbar-workspace-name">{workspaceName}</span>
          </div>
        </div>

        {/* ── Right: Notifications & User Profile ─────────────────────────── */}
        <div className="navbar-right">
          <button
            type="button"
            className="navbar-icon-btn"
            aria-label="Notifications"
            onClick={onNotificationClick}
          >
            {/* Bell SVG icon */}
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>

            {notificationCount > 0 && (
              <span className="navbar-notification-badge">
                {notificationCount > 9 ? '9+' : notificationCount}
              </span>
            )}
          </button>

          <span className="navbar-divider" aria-hidden="true" />

          {/* User Profile Trigger & Dropdown */}
          <div className="navbar-profile-wrapper">
            <button
              type="button"
              className="navbar-profile-btn"
              onClick={handleProfileToggle}
              aria-expanded={isMenuOpen}
              aria-haspopup="menu"
            >
              <div className="navbar-avatar">
                {showAvatarImage ? (
                  <img
                    src={avatarUrl}
                    alt={`${displayName} avatar`}
                    className="navbar-avatar-img"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <span>{getInitials(displayName)}</span>
                )}
              </div>

              <div className="navbar-user-info">
                <span className="navbar-username">{displayName}</span>
                <span className="navbar-role">{displayRole}</span>
              </div>

              {/* Dropdown chevron indicator */}
              <svg
                className={`navbar-chevron ${isMenuOpen ? 'navbar-chevron--open' : ''}`}
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {isMenuOpen && (
              <div className="navbar-dropdown" role="menu">
                <div className="navbar-dropdown-header">
                  <div className="navbar-dropdown-name">{displayName}</div>
                  <div className="navbar-dropdown-role">{displayRole}</div>
                </div>
                <button
                  type="button"
                  className="navbar-dropdown-item"
                  role="menuitem"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Profile
                </button>
                <button
                  type="button"
                  className="navbar-dropdown-item"
                  role="menuitem"
                  onClick={handleWorkspaceSettings}
                >
                  Workspace Settings
                </button>
                <button
                  type="button"
                  className="navbar-dropdown-item navbar-dropdown-item--danger"
                  role="menuitem"
                  onClick={handleSignOut}
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
