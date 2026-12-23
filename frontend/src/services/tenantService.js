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

const DEV_MOCK_TENANTS = {
  abc: {
    name: 'ABC Technologies',
    subdomain: 'abc',
    branding: {
      logoUrl: '',
      primaryColor: '#2563EB',
      companyTagline: 'Engineering the Future',
    },
  },
  xyz: {
    name: 'XYZ Solutions',
    subdomain: 'xyz',
    branding: {
      logoUrl: '',
      primaryColor: '#16A34A',
      companyTagline: 'Solving Tomorrow, Today',
    },
  },
};

const getDevMockTenant = () => {
  const host = (window.location.hostname || '').split(':')[0];
  const parts = host.split('.');
  if (parts.length <= 1) return null;

  const subdomain = parts[0].toLowerCase().trim();
  return DEV_MOCK_TENANTS[subdomain] || null;
};

const fetchTenantInfo = async () => {
  try {
    const response = await fetch('/api/tenant/info');

    if (!response.ok) {
      // Development-only fallback when local DB is not yet seeded (404)
      if (import.meta.env.DEV && response.status === 404) {
        const mockTenant = getDevMockTenant();
        if (mockTenant) return mockTenant;
      }

      // Parse the error body so the UI can show the right message (400, 403, etc.)
      const errorData = await response.json().catch(() => ({}));
      const error = new Error(errorData.message || 'Failed to load tenant');
      error.status = response.status;
      error.errorType = errorData.error || 'Unknown Error';
      throw error;
    }

    return response.json();
    // Returns: { name, subdomain, branding: { logoUrl, primaryColor, companyTagline } }
  } catch (err) {
    // Development-only fallback if local backend is unreachable
    if (import.meta.env.DEV && !err.status) {
      const mockTenant = getDevMockTenant();
      if (mockTenant) return mockTenant;
    }
    throw err;
  }
};

export default fetchTenantInfo;
