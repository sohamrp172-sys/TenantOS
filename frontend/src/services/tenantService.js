/**
 * tenantService.js  –  tenant branding API call
 *
 * Updated to use the shared Axios instance so the x-tenant-id header
 * is set automatically by the request interceptor in api.js.
 */

import api from './api';

/**
 * Fetch the current tenant's public branding.
 * Returns { name, subdomain, branding: { logoUrl, primaryColor, companyTagline } }
 * Called by TenantContext on app load, before the user logs in.
 */
const fetchTenantInfo = async () => {
  const res = await api.get('/tenant/info');
  return res.data;
};

export default fetchTenantInfo;
