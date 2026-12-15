/**
 * tenantRoutes.js  –  mounted at /api/tenants
 *
 *   POST /api/tenants/register  → company sign-up (public, no tenant needed)
 *   GET  /api/tenants/branding  → tenant name + logo + color (public, tenant-resolved)
 */

const express = require('express');
const tenantResolver = require('../middleware/tenantResolver');
const { registerTenant, getTenantBranding } = require('../controllers/tenantController');

const router = express.Router();

router.post('/register', registerTenant);
router.get('/branding', tenantResolver, getTenantBranding);

module.exports = router;
