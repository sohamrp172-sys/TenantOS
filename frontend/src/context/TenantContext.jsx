/**
 * TenantContext.jsx
 *
 * Fetches the current tenant's branding from the live backend on app load.
 * Applies the primary color as a CSS variable so the whole app recolors.
 * Sets the browser tab title to the company name.
 *
 * Uses the real /api/tenant/info endpoint via the shared Axios instance,
 * which automatically sends the x-tenant-id header on localhost.
 */

import { createContext, useState, useEffect } from 'react';
import fetchTenantInfo from '../services/tenantService';

export const TenantContext = createContext({
  tenant: null,
  loading: true,
  error: null,
});

export const TenantProvider = ({ children }) => {
  const [tenant, setTenant]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await fetchTenantInfo();
        setTenant(data);

        // Apply the company's primary color across the whole app
        if (data.branding?.primaryColor) {
          document.documentElement.style.setProperty(
            '--color-primary',
            data.branding.primaryColor
          );
        }

        // Update browser tab title
        document.title = `${data.name} – TenantOS`;
      } catch (err) {
        const res = err.response;
        setError({
          status:    res?.status        || 500,
          message:   res?.data?.message || err.message || 'Could not load workspace',
          errorType: res?.data?.error   || 'Error',
        });
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <TenantContext.Provider value={{ tenant, loading, error }}>
      {children}
    </TenantContext.Provider>
  );
};
