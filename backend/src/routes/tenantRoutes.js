/**
 * tenantRoutes.js  –  mounted at /api/tenants
 *
 *   POST /api/tenants/register  → company sign-up (public, no tenant needed)
 *   GET  /api/tenants/branding  → tenant name + logo + color (public, tenant-resolved)
 */

const express = require('express');
const tenantResolver = require('../middleware/tenantResolver');
const createRateLimiter = require('../middleware/rateLimiter');
const { registerTenant, getTenantBranding } = require('../controllers/tenantController');

const router = express.Router();

// Sign-up creates a whole database, so limit how often one IP can call it.
// Defaults: 10 per hour. Change with REGISTER_RATE_LIMIT_MAX / _WINDOW_MINUTES.
const registerLimiter = createRateLimiter({
  max: Number(process.env.REGISTER_RATE_LIMIT_MAX) || 10,
  windowMs: (Number(process.env.REGISTER_RATE_LIMIT_WINDOW_MINUTES) || 60) * 60 * 1000,
  message: 'Too many sign-up attempts from this address. Please try again later.',
});

router.post('/register', registerLimiter, registerTenant);
router.get('/branding', tenantResolver, getTenantBranding);

module.exports = router;
