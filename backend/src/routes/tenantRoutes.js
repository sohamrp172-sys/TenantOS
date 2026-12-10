/**
 * tenantRoutes.js
 *
 * Defines all API routes related to tenant information.
 *
 * Base path: /api/tenant  (mounted in app.js)
 *
 * Routes:
 *   GET /api/tenant/info   → returns tenant name + branding for the frontend
 *
 * Note: tenantResolver middleware runs BEFORE these routes (see app.js),
 * so req.tenant is always populated here.
 */

const express = require('express');
const { getTenantInfo } = require('../controllers/tenantController');

const router = express.Router();

// GET /api/tenant/info
router.get('/info', getTenantInfo);

module.exports = router;
