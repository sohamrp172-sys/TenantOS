/**
 * ErrorPage.jsx
 *
 * Shown when the tenant cannot be loaded. Covers three cases:
 *   - 400: No subdomain detected (user typed a plain localhost URL)
 *   - 403: Tenant exists but is inactive
 *   - 404: Subdomain not registered in TenantOS
 *   - 500: Server error
 *
 * Props:
 *   status    (number)  – HTTP status code from the backend
 *   message   (string)  – Human-readable error message
 *   errorType (string)  – Short error label e.g. "Tenant Not Found"
 */

const errorDetails = {
  400: {
    emoji: '🔗',
    title: 'Invalid URL',
    hint: 'Access TenantOS through your company subdomain, e.g. abc.localhost:5173',
  },
  403: {
    emoji: '🔒',
    title: 'Account Suspended',
    hint: 'This company account has been deactivated. Contact TenantOS support.',
  },
  404: {
    emoji: '🏢',
    title: 'Company Not Found',
    hint: 'No company is registered for this address. Check the URL and try again.',
  },
  500: {
    emoji: '⚙️',
    title: 'Server Error',
    hint: 'Something went wrong on our end. Please try again in a moment.',
  },
};

const ErrorPage = ({ status = 500, message, errorType }) => {
  const baseDetails = errorDetails[status] || errorDetails[500];
  const details =
    status === 403 && errorType === 'Unauthorized'
      ? {
          ...baseDetails,
          title: 'Access Denied',
          hint: message || 'You do not have permission to access this page.',
        }
      : baseDetails;

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <span style={styles.emoji}>{details.emoji}</span>
        <h1 style={styles.title}>{details.title}</h1>
        <p style={styles.hint}>{details.hint}</p>

        {/* Show the raw message in development for debugging */}
        {import.meta.env.DEV && message && (
          <div style={styles.devInfo}>
            <strong>Dev info:</strong> [{status}] {errorType} – {message}
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
    padding: '1rem',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    padding: '3rem 2.5rem',
    textAlign: 'center',
    maxWidth: '440px',
    width: '100%',
    boxShadow: '0 4px 6px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.06)',
  },
  emoji: {
    fontSize: '3rem',
    display: 'block',
    marginBottom: '1rem',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: '0.75rem',
  },
  hint: {
    fontSize: '1rem',
    color: '#64748b',
    lineHeight: '1.6',
  },
  devInfo: {
    marginTop: '1.5rem',
    padding: '0.75rem 1rem',
    backgroundColor: '#fef2f2',
    borderRadius: '6px',
    fontSize: '0.8rem',
    color: '#dc2626',
    textAlign: 'left',
    wordBreak: 'break-word',
  },
};

export default ErrorPage;
