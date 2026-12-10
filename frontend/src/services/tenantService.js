/**
 * tenantService.js
 *
 * Makes the API call to the backend to fetch tenant information.
 *
 * WHY a separate service file?
 *   Keeps API logic in one place. If the endpoint URL changes,
 *   you fix it here and every component that imports this file
 *   automatically gets the fix.
 *
 * HOW it works:
 *   The request goes to /api/tenant/info (a relative URL).
 *   Vite's proxy forwards it to http://localhost:5000/api/tenant/info.
 *   The Express backend reads the Host header (e.g. abc.localhost:5173)
 *   to resolve the tenant.
 *
 *   In production, the request would go directly to abc.tenantos.com/api/tenant/info
 *   – no proxy needed because the domain itself carries the subdomain.
 */

const fetchTenantInfo = async () => {
  const response = await fetch('/api/tenant/info');

  if (!response.ok) {
    // Parse the error body so the UI can show the right message
    const errorData = await response.json().catch(() => ({}));
    const error = new Error(errorData.message || 'Failed to load tenant');
    error.status = response.status;
    error.errorType = errorData.error || 'Unknown Error';
    throw error;
  }

  return response.json();
  // Returns: { name, subdomain, branding: { logoUrl, primaryColor, companyTagline } }
};

export default fetchTenantInfo;
