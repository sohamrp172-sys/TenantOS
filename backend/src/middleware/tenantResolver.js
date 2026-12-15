/**
 * tenantResolver.js  –  Tenant resolution middleware (Member 1)
 *
 * Runs before every tenant-scoped route:
 *   1. Work out the subdomain from the hostname ("abc.localhost" → "abc").
 *      Local testing only: on plain localhost (not in production) we also
 *      accept an "x-tenant-id: abc" header, so Postman works without hosts
 *      file changes.
 *   2. Look the tenant up in the master DB.
 *   3. Unknown → 404. Inactive → 403.
 *   4. Get that tenant's DB connection (503 if the DB is unreachable).
 *   5. Attach req.tenant and req.tenantDb, then call next().
 *
 * SECURITY: the header only *names* a tenant; it is still checked against
 * the master DB, and it grants no access to data. The auth middleware must
 * still verify that the logged-in user's token belongs to req.tenant.
 */

const Tenant = require('../models/Tenant');
const extractSubdomain = require('../utils/extractSubdomain');
const { getConnection } = require('../services/dbConnectionManager');

const SUBDOMAIN_PATTERN = /^[a-z0-9-]{1,63}$/;
const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

const resolveSubdomain = (req) => {
  const fromHost = extractSubdomain(req.hostname);
  if (fromHost) return fromHost;

  const isLocalDev =
    process.env.NODE_ENV !== 'production' && LOCAL_HOSTS.includes(req.hostname);
  const header = req.get('x-tenant-id');
  if (isLocalDev && header) {
    const value = header.trim().toLowerCase();
    if (SUBDOMAIN_PATTERN.test(value)) return value;
  }
  return null;
};

const tenantResolver = async (req, res, next) => {
  const subdomain = resolveSubdomain(req);

  if (!subdomain) {
    return res.status(400).json({
      error: 'Bad Request',
      message:
        'No tenant found in the request. Use a tenant URL like abc.localhost:5000 ' +
        '(or the x-tenant-id header on localhost during development).',
    });
  }

  let tenant;
  try {
    tenant = await Tenant.findOne({ subdomain }).lean();
  } catch (error) {
    console.error('tenantResolver: master DB lookup failed:', error.message);
    return res.status(503).json({
      error: 'Service Unavailable',
      message: 'Could not reach the tenant registry. Please try again.',
    });
  }

  if (!tenant) {
    return res.status(404).json({
      error: 'Tenant Not Found',
      message: `No tenant registered for subdomain "${subdomain}".`,
    });
  }

  if (tenant.status !== 'active') {
    return res.status(403).json({
      error: 'Tenant Inactive',
      message: `The tenant "${tenant.name}" is currently inactive. Contact support.`,
    });
  }

  try {
    req.tenantDb = await getConnection(tenant.dbName);
  } catch (error) {
    console.error(`tenantResolver: cannot open DB for "${subdomain}":`, error.message);
    return res.status(503).json({
      error: 'Service Unavailable',
      message: 'This workspace database is temporarily unavailable.',
    });
  }

  req.tenant = tenant;
  return next();
};

module.exports = tenantResolver;
