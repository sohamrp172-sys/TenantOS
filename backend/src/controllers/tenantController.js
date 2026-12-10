/**
 * tenantController.js
 *
 * Handles HTTP requests related to tenant information.
 *
 * By the time any function here runs, tenantResolver middleware has already:
 *   - Verified the tenant exists and is active
 *   - Attached req.tenant (the tenant document)
 *   - Attached req.tenantDb (the tenant's DB connection)
 *
 * So controllers don't repeat tenant validation – they just use req.tenant.
 */

/**
 * GET /api/tenant/info
 *
 * Returns public tenant information to the React frontend.
 * The frontend uses this to display the correct company name and branding.
 *
 * We deliberately exclude the dbName and internal fields –
 * the browser has no business knowing which database we use.
 */
const getTenantInfo = (req, res) => {
  const { name, subdomain, branding } = req.tenant;

  return res.status(200).json({
    name,
    subdomain,
    branding: {
      logoUrl: branding?.logoUrl || '',
      primaryColor: branding?.primaryColor || '#2563EB',
      companyTagline: branding?.companyTagline || '',
    },
  });
};

module.exports = { getTenantInfo };
