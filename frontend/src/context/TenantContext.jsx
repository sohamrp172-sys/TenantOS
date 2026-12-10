/**
 * TenantContext.jsx
 *
 * React Context that holds the current tenant's information.
 * Every component in the app can read tenant data through this context
 * without prop-drilling.
 *
 * What it does:
 *   1. Reads window.location.host on mount to get the subdomain
 *   2. Calls the backend /api/tenant/info endpoint
 *   3. Stores the result: { name, subdomain, branding }
 *   4. Sets CSS variable --color-primary so the whole app recolors
 *   5. Updates the browser tab title to the company name
 *   6. Provides a loading state while the fetch is in progress
 *   7. Provides an error state if the tenant is not found or inactive
 *
 * Usage in any component:
 *   import { useTenant } from '../hooks/useTenant';
 *   const { tenant, loading, error } = useTenant();
 */

import { createContext, useState, useEffect } from 'react';
import fetchTenantInfo from '../services/tenantService';

// Create the context with a safe default value
export const TenantContext = createContext({
  tenant: null,
  loading: true,
  error: null,
});

export const TenantProvider = ({ children }) => {
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadTenant = async () => {
      try {
        setLoading(true);

        const data = await fetchTenantInfo();
        setTenant(data);

        // Apply the tenant's primary color as a CSS variable on the root element.
        // Every CSS rule that uses var(--color-primary) updates automatically.
        if (data.branding?.primaryColor) {
          document.documentElement.style.setProperty(
            '--color-primary',
            data.branding.primaryColor
          );
        }

        // Update the browser tab title to the company name
        document.title = `${data.name} – TenantOS`;

      } catch (err) {
        setError({
          status: err.status || 500,
          message: err.message || 'An unexpected error occurred',
          errorType: err.errorType || 'Error',
        });
      } finally {
        setLoading(false);
      }
    };

    loadTenant();
  }, []); // runs once when the app mounts

  return (
    <TenantContext.Provider value={{ tenant, loading, error }}>
      {children}
    </TenantContext.Provider>
  );
};
