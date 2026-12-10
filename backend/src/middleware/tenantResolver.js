/**
 * tenantResolver.js  –  The core multi-tenant middleware
 *
 * This runs on EVERY request before any route handler.
 *
 * What it does, step by step:
 *   1. Reads req.hostname  (set by Express from the Host header)
 *   2. Calls extractSubdomain() to get e.g. "abc" from "abc.localhost"
 *   3. If no subdomain → 400 Bad Request
 *   4. Queries the master DB for a tenant with that subdomain
 *   5. If not found → 404 Not Found
 *   6. If found but status is "inactive" → 403 Forbidden
 *   7. Gets (or creates) a DB connection for that tenant
 *   8. Attaches two things to the request:
 *        req.tenant   – the full Tenant document (name, branding, etc.)
 *        req.tenantDb – the Mongoose connection for that tenant's database
 *   9. Calls next() so the route handler can run
 *
 * SECURITY:
 *   - We never trust a tenant ID from the request body or headers.
 *   - Tenant identity is derived entirely from the network hostname.
 *   - The tenant DB connection is resolved server-side from the master DB record.
 */

const Tenant = require('../models/Tenant');
const extractSubdomain = require('../utils/extractSubdomain');
const { getConnection } = require('../services/dbConnectionManager');

const tenantResolver = async (req, res, next) => {
  try {
    // ── Step 1: Extract subdomain from hostname ──────────────────────────────
    const subdomain = extractSubdomain(req.hostname);

    if (!subdomain) {
      return res.status(400).json({
        error: 'Bad Request',
        message:
          'No tenant subdomain found in the request hostname. ' +
          'Use a URL like abc.localhost:5000',
      });
    }

    // ── Step 2: Look up the tenant in the master database ────────────────────
    const tenant = await Tenant.findOne({ subdomain }).lean();
    // .lean() returns a plain JS object instead of a Mongoose document
    // This is faster for read-only use, which is all we need here.

    if (!tenant) {
      return res.status(404).json({
        error: 'Tenant Not Found',
        message: `No tenant registered for subdomain "${subdomain}".`,
      });
    }

    // ── Step 3: Check the tenant is active ───────────────────────────────────
    if (tenant.status !== 'active') {
      return res.status(403).json({
        error: 'Tenant Inactive',
        message: `The tenant "${tenant.name}" is currently inactive. Contact support.`,
      });
    }

    // ── Step 4: Get the correct database connection for this tenant ──────────
    const tenantDb = await getConnection(tenant.dbName);

    // ── Step 5: Attach to the request object for downstream use ─────────────
    req.tenant = tenant;       // e.g. { name: "ABC Technologies", subdomain: "abc", branding: {...} }
    req.tenantDb = tenantDb;   // Mongoose connection pointed at "tenant_abc"

    next(); // hand control to the next middleware / route handler

  } catch (error) {
    console.error('tenantResolver error:', error.message);
    return res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to resolve tenant. Please try again.',
    });
  }
};

module.exports = tenantResolver;
