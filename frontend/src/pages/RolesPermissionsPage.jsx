/**
 * RolesPermissionsPage.jsx
 *
 * Roles & Permissions page for TenantOS.
 * Reuses the shared Navbar and Sidebar components and provides
 * role selection, an interactive permissions matrix, and a
 * frontend-only Create Role modal using placeholder data.
 */

import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import PageStatus from '../components/PageStatus';
import './RolesPermissionsPage.css';

const INITIAL_ROLES = [
  {
    id: 'tenant-admin',
    name: 'Tenant Admin',
    description: 'Full administrative control over workspace users, roles, billing, and settings.',
    memberCount: 3,
    type: 'System',
  },
  {
    id: 'manager',
    name: 'Manager',
    description: 'Manages team members and views workspace usage without billing or settings access.',
    memberCount: 8,
    type: 'Custom',
  },
  {
    id: 'member',
    name: 'Member',
    description: 'Standard workspace collaborator with read-only visibility into team members.',
    memberCount: 24,
    type: 'System',
  },
  {
    id: 'viewer',
    name: 'Viewer',
    description: 'Read-only access for stakeholders and auditors reviewing workspace activity.',
    memberCount: 7,
    type: 'System',
  },
];

const PERMISSION_GROUPS = [
  {
    id: 'user-management',
    title: 'User Management',
    permissions: [
      {
        id: 'users.view',
        label: 'View Users',
        description: 'View the workspace member directory and user status details.',
      },
      {
        id: 'users.create',
        label: 'Create & Invite Users',
        description: 'Invite new members to join the workspace.',
      },
      {
        id: 'users.edit',
        label: 'Edit Users',
        description: 'Update user profiles, roles, and active status.',
      },
      {
        id: 'users.delete',
        label: 'Remove Users',
        description: 'Remove or deactivate members from the workspace.',
      },
    ],
  },
  {
    id: 'roles-permissions',
    title: 'Roles & Permissions',
    permissions: [
      {
        id: 'roles.view',
        label: 'View Roles',
        description: 'View workspace roles and their assigned permissions.',
      },
      {
        id: 'roles.manage',
        label: 'Manage Roles',
        description: 'Create custom roles and modify permission assignments.',
      },
    ],
  },
  {
    id: 'billing-usage',
    title: 'Billing & Usage',
    permissions: [
      {
        id: 'billing.view',
        label: 'View Billing & Usage',
        description: 'View current subscription plan, invoices, and usage metrics.',
      },
      {
        id: 'billing.manage',
        label: 'Manage Billing',
        description: 'Upgrade plans, update payment methods, and manage subscriptions.',
      },
    ],
  },
  {
    id: 'workspace-settings',
    title: 'Workspace Settings',
    permissions: [
      {
        id: 'settings.manage',
        label: 'Manage Workspace Settings',
        description: 'Configure tenant branding, security policies, and general settings.',
      },
    ],
  },
];

/* Placeholder permission assignments per role for UI demonstration */
const INITIAL_ROLE_PERMISSIONS = {
  'tenant-admin': [
    'users.view',
    'users.create',
    'users.edit',
    'users.delete',
    'roles.view',
    'roles.manage',
    'billing.view',
    'billing.manage',
    'settings.manage',
  ],
  manager: [
    'users.view',
    'users.create',
    'users.edit',
    'roles.view',
    'billing.view',
  ],
  member: ['users.view', 'roles.view'],
  viewer: ['users.view'],
};

const RolesPermissionsPage = () => {
  const [activeItem, setActiveItem] = useState('roles');
  // Local UI-preview state to test loading & error states without a backend
  const [uiStatus, setUiStatus] = useState('ready');
  const [roles, setRoles] = useState(INITIAL_ROLES);
  const [selectedRoleId, setSelectedRoleId] = useState('tenant-admin');
  const [rolePermissions, setRolePermissions] = useState(INITIAL_ROLE_PERMISSIONS);
  const [noticeMessage, setNoticeMessage] = useState('');

  // Create Role modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [formErrors, setFormErrors] = useState({});

  // Keep selectedRoleId valid whenever the roles list changes
  useEffect(() => {
    if (roles.length === 0) return;
    const stillExists = roles.some((role) => role.id === selectedRoleId);
    if (!stillExists) {
      setSelectedRoleId(roles[0].id);
    }
  }, [roles, selectedRoleId]);

  const selectedRole =
    roles.find((role) => role.id === selectedRoleId) || roles[0] || null;
  const currentPermissions = selectedRole
    ? rolePermissions[selectedRole.id] || []
    : [];

  // Derive summary card counts from roles state
  const totalRolesCount = roles.length;
  const systemRolesCount = roles.filter((role) => role.type === 'System').length;
  const customRolesCount = roles.filter((role) => role.type === 'Custom').length;
  const assignedMembersCount = roles.reduce(
    (sum, role) => sum + (role.memberCount || 0),
    0
  );

  const summaryCards = [
    {
      id: 'total-roles',
      label: 'Total Roles',
      value: String(totalRolesCount),
      meta: 'Configured in workspace',
    },
    {
      id: 'system-roles',
      label: 'System Roles',
      value: String(systemRolesCount),
      meta: 'Built-in defaults',
    },
    {
      id: 'custom-roles',
      label: 'Custom Roles',
      value: String(customRolesCount),
      meta: 'Workspace-defined',
    },
    {
      id: 'assigned-members',
      label: 'Assigned Members',
      value: String(assignedMembersCount),
      meta: 'Across all roles',
    },
  ];

  const resetCreateForm = () => {
    setNewRoleName('');
    setNewRoleDesc('');
    setFormErrors({});
  };

  const handleCloseCreateModal = () => {
    setIsCreateModalOpen(false);
    resetCreateForm();
  };

  // Close Create Role modal when pressing Escape
  useEffect(() => {
    if (!isCreateModalOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        handleCloseCreateModal();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isCreateModalOpen]);

  const handleTogglePermission = (permissionId) => {
    if (!selectedRole) return;
    setRolePermissions((prev) => {
      const existing = prev[selectedRole.id] || [];
      const updated = existing.includes(permissionId)
        ? existing.filter((id) => id !== permissionId)
        : [...existing, permissionId];

      return {
        ...prev,
        [selectedRole.id]: updated,
      };
    });
  };

  const handleSavePermissions = () => {
    if (!selectedRole) return;
    setNoticeMessage(
      `Preview only: Saved ${currentPermissions.length} permission(s) for "${selectedRole.name}". No backend changes were made.`
    );
  };

  const validateCreateForm = () => {
    const errors = {};
    if (!newRoleName.trim()) {
      errors.name = 'Please enter a role name.';
    }
    if (!newRoleDesc.trim()) {
      errors.description = 'Please enter a short description.';
    }
    return errors;
  };

  const handleCreateRoleSubmit = (event) => {
    event.preventDefault();
    const errors = validateCreateForm();

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setNoticeMessage(
      `Preview only: Role "${newRoleName.trim()}" validated. No backend role was created.`
    );
    handleCloseCreateModal();
  };

  return (
    <div className="roles-page-shell">
      {/* Top Navigation Bar */}
      <Navbar
        workspaceName="Acme Technologies"
        username="Alex Rivera"
        role="Tenant Admin"
        notificationCount={2}
      />

      {/* Left Sidebar + Main Content */}
      <div className="roles-page-body">
        <Sidebar
          activeItem={activeItem}
          onItemClick={(itemId) => setActiveItem(itemId)}
        />

        <main className="roles-page-main">
          {/* Page Header */}
          <header className="roles-page-header">
            <div>
              <h1 className="roles-page-title">Roles &amp; Permissions</h1>
              <p className="roles-page-subtitle">
                Configure workspace roles and review access permissions across TenantOS modules.
              </p>
            </div>

            <button
              type="button"
              className="btn-primary roles-create-btn"
              onClick={() => {
                resetCreateForm();
                setIsCreateModalOpen(true);
              }}
            >
              + Create Role
            </button>
          </header>

          {/* Dismissible Preview Notice */}
          {noticeMessage && (
            <div className="roles-notice-banner" role="status">
              <span>{noticeMessage}</span>
              <button
                type="button"
                className="roles-notice-close"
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
                  ? 'Loading roles and permission matrix…'
                  : 'Unable to load roles and permissions. Please try again.'
              }
              onRetry={() => setUiStatus('ready')}
            />
          ) : (
            <>
              {/* Summary KPI Cards */}
          <section className="roles-summary-grid" aria-label="Role summary metrics">
            {summaryCards.map((card) => (
              <article key={card.id} className="roles-summary-card">
                <span className="roles-summary-label">{card.label}</span>
                <span className="roles-summary-value">{card.value}</span>
                <span className="roles-summary-meta">{card.meta}</span>
              </article>
            ))}
          </section>

          {/* Two-Column Roles & Permissions Workspace */}
          <div className="roles-workspace-grid">
            {/* Left Panel: Roles List */}
            <section className="roles-panel" aria-label="Workspace roles">
              <div className="roles-panel-header">
                <div>
                  <h2 className="roles-panel-title">Workspace Roles</h2>
                  <p className="roles-panel-subtitle">Select a role to view permissions</p>
                </div>
                <span className="roles-count-badge">{roles.length} roles</span>
              </div>

              <div className="roles-list">
                {roles.map((role) => {
                  const isSelected = selectedRole?.id === role.id;

                  return (
                    <button
                      key={role.id}
                      type="button"
                      className={`role-card ${isSelected ? 'role-card--selected' : ''}`}
                      onClick={() => setSelectedRoleId(role.id)}
                      aria-pressed={isSelected}
                    >
                      <div className="role-card-top">
                        <span className="role-card-name">{role.name}</span>
                        <span
                          className={`role-type-badge ${
                            role.type === 'System'
                              ? 'role-type-badge--system'
                              : 'role-type-badge--custom'
                          }`}
                        >
                          {role.type}
                        </span>
                      </div>
                      <p className="role-card-desc">{role.description}</p>
                      <span className="role-card-members">
                        {role.memberCount} assigned members
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Right Panel: Permissions Matrix */}
            <section className="roles-panel" aria-label="Permissions matrix">
              <div className="roles-panel-header">
                <div>
                  <h2 className="roles-panel-title">
                    Permissions{selectedRole ? ` — ${selectedRole.name}` : ''}
                  </h2>
                  <p className="roles-panel-subtitle">
                    {selectedRole ? selectedRole.description : 'No role selected'}
                  </p>
                </div>
                <span className="roles-count-badge">
                  {currentPermissions.length} enabled
                </span>
              </div>

              <div className="permissions-body">
                {PERMISSION_GROUPS.map((group) => (
                  <div key={group.id} className="permission-group">
                    <div className="permission-group-header">{group.title}</div>

                    <div className="permission-items">
                      {group.permissions.map((perm) => {
                        const isChecked = currentPermissions.includes(perm.id);

                        return (
                          <label key={perm.id} className="permission-row">
                            <input
                              type="checkbox"
                              className="permission-checkbox"
                              checked={isChecked}
                              onChange={() => handleTogglePermission(perm.id)}
                            />
                            <div className="permission-info">
                              <div className="permission-label-row">
                                <span className="permission-label">{perm.label}</span>
                                <code className="permission-key">{perm.id}</code>
                              </div>
                              <p className="permission-desc">{perm.description}</p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="permissions-footer">
                <span className="permissions-footer-note">
                  Placeholder UI only — changes are stored in local component state.
                </span>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleSavePermissions}
                >
                  Save Permissions
                </button>
              </div>
            </section>
          </div>
            </>
          )}
        </main>
      </div>

      {/* Create Role Modal (Frontend-Only Placeholder) */}
      {isCreateModalOpen && (
        <div
          className="roles-modal-backdrop"
          onClick={handleCloseCreateModal}
          role="presentation"
        >
          <div
            className="roles-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-role-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="roles-modal-header">
              <h2 id="create-role-modal-title" className="roles-modal-title">
                Create Role
              </h2>
              <button
                type="button"
                className="roles-modal-close"
                aria-label="Close create role modal"
                onClick={handleCloseCreateModal}
              >
                ×
              </button>
            </div>

            <form className="roles-modal-form" onSubmit={handleCreateRoleSubmit} noValidate>
              <div className="roles-form-field">
                <label htmlFor="role-name-input" className="roles-form-label">
                  Role Name
                </label>
                <input
                  id="role-name-input"
                  type="text"
                  className="roles-form-input"
                  placeholder="e.g. Billing Coordinator"
                  value={newRoleName}
                  onChange={(e) => {
                    setNewRoleName(e.target.value);
                    if (formErrors.name) {
                      setFormErrors((prev) => ({ ...prev, name: '' }));
                    }
                  }}
                />
                {formErrors.name && (
                  <span className="roles-form-error">{formErrors.name}</span>
                )}
              </div>

              <div className="roles-form-field">
                <label htmlFor="role-desc-input" className="roles-form-label">
                  Description
                </label>
                <textarea
                  id="role-desc-input"
                  className="roles-form-textarea"
                  placeholder="Briefly describe what this role can access..."
                  value={newRoleDesc}
                  onChange={(e) => {
                    setNewRoleDesc(e.target.value);
                    if (formErrors.description) {
                      setFormErrors((prev) => ({ ...prev, description: '' }));
                    }
                  }}
                />
                {formErrors.description && (
                  <span className="roles-form-error">{formErrors.description}</span>
                )}
              </div>

              <div className="roles-modal-footer">
                <button
                  type="button"
                  className="roles-cancel-btn"
                  onClick={handleCloseCreateModal}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RolesPermissionsPage;
