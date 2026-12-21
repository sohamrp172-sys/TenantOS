/**
 * BrandingSettingsPage.jsx
 *
 * Branding Settings page for TenantOS.
 * Reuses the shared Navbar and Sidebar components and provides a
 * frontend-only form to customize workspace branding with a live preview.
 */

import { useState } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import PageStatus from '../components/PageStatus';
import './BrandingSettingsPage.css';

const DEFAULT_BRANDING = {
  companyName: 'Acme Technologies',
  companyTagline: 'Streamline your multi-tenant operations',
  logoUrl: '',
  primaryColor: '#2563eb',
};

const PRESET_COLORS = [
  { label: 'Ocean Blue', hex: '#2563eb' },
  { label: 'Emerald Green', hex: '#16a34a' },
  { label: 'Indigo', hex: '#4f46e5' },
  { label: 'Violet', hex: '#7c3aed' },
  { label: 'Crimson Rose', hex: '#e11d48' },
  { label: 'Slate Dark', hex: '#0f172a' },
];

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

const isValidHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const BrandingSettingsPage = () => {
  // Local UI-preview state to test loading & error states without a backend
  const [uiStatus, setUiStatus] = useState('ready');
  // Branding form state
  const [companyName, setCompanyName] = useState(DEFAULT_BRANDING.companyName);
  const [companyTagline, setCompanyTagline] = useState(DEFAULT_BRANDING.companyTagline);
  const [logoUrl, setLogoUrl] = useState(DEFAULT_BRANDING.logoUrl);
  const [primaryColor, setPrimaryColor] = useState(DEFAULT_BRANDING.primaryColor);
  const [hexInput, setHexInput] = useState(DEFAULT_BRANDING.primaryColor);

  const [logoLoadError, setLogoLoadError] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [noticeMessage, setNoticeMessage] = useState('');

  const trimmedName = companyName.trim();
  const trimmedLogoUrl = logoUrl.trim();
  const hasValidLogoUrl = trimmedLogoUrl && isValidHttpUrl(trimmedLogoUrl) && !logoLoadError;
  const previewColor = HEX_COLOR_REGEX.test(primaryColor)
    ? primaryColor
    : DEFAULT_BRANDING.primaryColor;
  const companyInitial = (trimmedName || 'T').charAt(0).toUpperCase();

  const handleLogoUrlChange = (event) => {
    const value = event.target.value;
    setLogoUrl(value);
    setLogoLoadError(false);

    if (formErrors.logoUrl) {
      setFormErrors((prev) => ({ ...prev, logoUrl: '' }));
    }
  };

  const handleColorPickerChange = (event) => {
    const selectedHex = event.target.value.toUpperCase();
    setPrimaryColor(selectedHex);
    setHexInput(selectedHex);

    if (formErrors.primaryColor) {
      setFormErrors((prev) => ({ ...prev, primaryColor: '' }));
    }
  };

  const handleHexInputChange = (event) => {
    const rawValue = event.target.value;
    const normalized = rawValue.startsWith('#') ? rawValue : `#${rawValue}`;
    setHexInput(normalized);

    if (HEX_COLOR_REGEX.test(normalized)) {
      setPrimaryColor(normalized.toUpperCase());
      if (formErrors.primaryColor) {
        setFormErrors((prev) => ({ ...prev, primaryColor: '' }));
      }
    }
  };

  const handlePresetSelect = (hex) => {
    const upperHex = hex.toUpperCase();
    setPrimaryColor(upperHex);
    setHexInput(upperHex);

    if (formErrors.primaryColor) {
      setFormErrors((prev) => ({ ...prev, primaryColor: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!trimmedName) {
      errors.companyName = 'Please enter a company or workspace name.';
    }

    if (trimmedLogoUrl && !isValidHttpUrl(trimmedLogoUrl)) {
      errors.logoUrl = 'Please enter a valid http:// or https:// image URL.';
    }

    if (!HEX_COLOR_REGEX.test(hexInput)) {
      errors.primaryColor = 'Please enter a valid 6-digit hex color (e.g. #2563EB).';
    }

    return errors;
  };

  const handleSaveChanges = (event) => {
    event.preventDefault();
    const errors = validateForm();

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setNoticeMessage('');
      return;
    }

    setFormErrors({});
    setNoticeMessage(
      `Preview only: Branding settings validated for "${trimmedName}" (${previewColor}). No changes were saved to the database.`
    );
  };

  const handleResetToDefault = () => {
    setCompanyName(DEFAULT_BRANDING.companyName);
    setCompanyTagline(DEFAULT_BRANDING.companyTagline);
    setLogoUrl(DEFAULT_BRANDING.logoUrl);
    setPrimaryColor(DEFAULT_BRANDING.primaryColor);
    setHexInput(DEFAULT_BRANDING.primaryColor);
    setLogoLoadError(false);
    setFormErrors({});
    setNoticeMessage('Branding settings reset to default sample values (preview only).');
  };

  return (
    <div className="branding-page-shell">
      {/* Top Navigation Bar */}
      <Navbar
        workspaceName={trimmedName || DEFAULT_BRANDING.companyName}
        username="Alex Rivera"
        role="Tenant Admin"
        notificationCount={2}
      />

      {/* Left Sidebar + Main Content */}
      <div className="branding-page-body">
        <Sidebar
          activeItem="settings"
          onItemClick={(itemId) => {
            if (itemId !== 'settings') {
              setNoticeMessage(
                `Preview only: Sidebar navigation to "${itemId}" will be connected when App.jsx routing is integrated.`
              );
            }
          }}
        />

        <main className="branding-page-main">
          {/* Page Header */}
          <header className="branding-page-header">
            <h1 className="branding-page-title">Branding Settings</h1>
            <p className="branding-page-subtitle">
              Customize your workspace name, tagline, logo, and primary brand color.
            </p>
          </header>

          {/* Dismissible Frontend-Only Notification */}
          {noticeMessage && (
            <div className="branding-notice-banner" role="status">
              <span>{noticeMessage}</span>
              <button
                type="button"
                className="branding-notice-close"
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
                  ? 'Loading branding settings…'
                  : 'Unable to load branding settings. Please try again.'
              }
              onRetry={() => setUiStatus('ready')}
            />
          ) : (
            <>
              {/* Two-Column Branding Form & Live Preview */}
          <div className="branding-workspace-grid">
            {/* Left Panel: Branding Form */}
            <section className="branding-panel" aria-label="Branding configuration form">
              <div className="branding-panel-header">
                <div>
                  <h2 className="branding-panel-title">Workspace Identity</h2>
                  <p className="branding-panel-subtitle">
                    Update your tenant&apos;s visual appearance across the portal
                  </p>
                </div>
              </div>

              <form className="branding-form" onSubmit={handleSaveChanges} noValidate>
                {/* Company / Workspace Name */}
                <div className="branding-form-field">
                  <label htmlFor="company-name" className="branding-form-label">
                    Company / Workspace Name
                  </label>
                  <input
                    id="company-name"
                    type="text"
                    className="branding-form-input"
                    placeholder="e.g. Acme Technologies"
                    value={companyName}
                    onChange={(e) => {
                      setCompanyName(e.target.value);
                      if (formErrors.companyName) {
                        setFormErrors((prev) => ({ ...prev, companyName: '' }));
                      }
                    }}
                  />
                  {formErrors.companyName && (
                    <span className="branding-form-error">{formErrors.companyName}</span>
                  )}
                </div>

                {/* Company Tagline */}
                <div className="branding-form-field">
                  <label htmlFor="company-tagline" className="branding-form-label">
                    Company Tagline
                  </label>
                  <input
                    id="company-tagline"
                    type="text"
                    className="branding-form-input"
                    placeholder="e.g. Streamline your multi-tenant operations"
                    value={companyTagline}
                    onChange={(e) => setCompanyTagline(e.target.value)}
                  />
                </div>

                {/* Logo URL + Thumbnail Preview */}
                <div className="branding-form-field">
                  <label htmlFor="logo-url" className="branding-form-label">
                    Logo URL
                  </label>
                  <div className="branding-logo-row">
                    <div className="branding-logo-thumb" aria-label="Logo thumbnail preview">
                      {hasValidLogoUrl ? (
                        <img
                          src={trimmedLogoUrl}
                          alt="Company logo preview"
                          className="branding-logo-thumb-img"
                          onError={() => setLogoLoadError(true)}
                        />
                      ) : (
                        <div
                          className="branding-logo-thumb-fallback"
                          style={{ backgroundColor: previewColor }}
                        >
                          {companyInitial}
                        </div>
                      )}
                    </div>

                    <div className="branding-logo-input-wrap">
                      <input
                        id="logo-url"
                        type="url"
                        className="branding-form-input"
                        placeholder="https://example.com/logo.png"
                        value={logoUrl}
                        onChange={handleLogoUrlChange}
                      />
                    </div>
                  </div>
                  <span className="branding-form-hint">
                    Leave blank to use your workspace initial badge as a fallback.
                  </span>
                  {formErrors.logoUrl && (
                    <span className="branding-form-error">{formErrors.logoUrl}</span>
                  )}
                </div>

                {/* Primary Brand Color Picker + Hex Input + Presets */}
                <div className="branding-form-field">
                  <label htmlFor="hex-color-input" className="branding-form-label">
                    Primary Brand Color
                  </label>

                  <div className="branding-color-controls">
                    <input
                      id="color-picker"
                      type="color"
                      className="branding-color-picker"
                      aria-label="Pick primary brand color"
                      value={previewColor}
                      onChange={handleColorPickerChange}
                    />
                    <input
                      id="hex-color-input"
                      type="text"
                      className="branding-form-input branding-hex-input"
                      maxLength={7}
                      placeholder="#2563EB"
                      value={hexInput}
                      onChange={handleHexInputChange}
                    />
                  </div>

                  <div className="branding-swatches" role="group" aria-label="Preset brand colors">
                    {PRESET_COLORS.map((preset) => {
                      const isSelected =
                        previewColor.toLowerCase() === preset.hex.toLowerCase();

                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          className={`branding-swatch ${
                            isSelected ? 'branding-swatch--selected' : ''
                          }`}
                          style={{ backgroundColor: preset.hex }}
                          title={`${preset.label} (${preset.hex})`}
                          aria-label={`Select ${preset.label}`}
                          aria-pressed={isSelected}
                          onClick={() => handlePresetSelect(preset.hex)}
                        />
                      );
                    })}
                  </div>

                  {formErrors.primaryColor && (
                    <span className="branding-form-error">{formErrors.primaryColor}</span>
                  )}
                </div>

                {/* Form Actions */}
                <div className="branding-form-footer">
                  <button
                    type="button"
                    className="branding-reset-btn"
                    onClick={handleResetToDefault}
                  >
                    Reset to Default
                  </button>
                  <button type="submit" className="btn-primary">
                    Save Changes
                  </button>
                </div>
              </form>
            </section>

            {/* Right Panel: Live Brand Preview */}
            <section className="branding-panel" aria-label="Live branding preview">
              <div className="branding-panel-header">
                <div>
                  <h2 className="branding-panel-title">Live Preview</h2>
                  <p className="branding-panel-subtitle">
                    Updates immediately as you edit
                  </p>
                </div>
                <span className="branding-live-badge">Live</span>
              </div>

              <div className="branding-preview-body">
                {/* Sample Mini Dashboard Header */}
                <div className="preview-mini-navbar">
                  <div className="preview-mini-brand">
                    <span
                      className="preview-mini-dot"
                      style={{ backgroundColor: previewColor }}
                      aria-hidden="true"
                    />
                    <span className="preview-mini-name">
                      {trimmedName || 'Your Workspace'}
                    </span>
                  </div>
                  <span className="preview-mini-pill">Dashboard Header</span>
                </div>

                {/* Sample Tenant Login Card */}
                <div className="preview-login-card">
                  <div className="preview-login-logo">
                    {hasValidLogoUrl ? (
                      <img
                        src={trimmedLogoUrl}
                        alt="Live preview logo"
                        className="preview-login-logo-img"
                      />
                    ) : (
                      <div
                        className="preview-login-logo-fallback"
                        style={{ backgroundColor: previewColor }}
                      >
                        {companyInitial}
                      </div>
                    )}
                  </div>

                  <h3 className="preview-login-title">
                    Welcome to {trimmedName || 'Your Workspace'}
                  </h3>
                  <p className="preview-login-tagline">
                    {companyTagline.trim() || 'Your company tagline appears here'}
                  </p>

                  <div className="preview-mock-fields" aria-hidden="true">
                    <div className="preview-mock-input" />
                    <div className="preview-mock-input" />
                  </div>

                  <button
                    type="button"
                    className="preview-sample-btn"
                    style={{ backgroundColor: previewColor }}
                  >
                    Sign in to Workspace
                  </button>
                </div>

                <div className="preview-color-readout">
                  <span>Active Primary Color</span>
                  <code className="preview-color-code">{previewColor}</code>
                </div>
              </div>
            </section>
          </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default BrandingSettingsPage;
