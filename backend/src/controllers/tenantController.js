/**
 * tenantController.js
 *
 * getTenantBranding – public tenant info for the login screen (runs after
 *                     tenantResolver, so req.tenant is set).
 * registerTenant    – company sign-up (no tenant context needed).
 */

const { registerTenant: provisionTenant, ProvisioningError } = require('../services/tenantProvisioning');

/**
 * GET /api/tenants/branding   (also GET /api/tenant/info for the current frontend)
 * Returns only public fields. dbName and internal IDs are never sent.
 */
const getTenantBranding = (req, res) => {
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

/**
 * POST /api/tenants/register
 * Body: { companyName, subdomain, adminName, adminEmail, password }
 */
const registerTenant = async (req, res, next) => {
  try {
    const result = await provisionTenant(req.body);
    return res.status(201).json({ message: 'Company registered successfully.', ...result });
  } catch (error) {
    if (error instanceof ProvisioningError) {
      return res.status(error.status).json({
        error: error.status === 409 ? 'Conflict' : 'Bad Request',
        message: error.message,
        ...(error.details && { details: error.details }),
      });
    }
    return next(error);
  }
};

module.exports = { getTenantBranding, registerTenant, getTenantInfo: getTenantBranding };
