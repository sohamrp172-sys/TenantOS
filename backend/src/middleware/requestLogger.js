/**
 * requestLogger.js  –  one log line per request, including the tenant
 *
 *   2026-12-17T15:30:12.456Z abc POST /api/tenants/register 201 14ms
 *
 * The line is written when the response finishes, so the status code, the
 * duration and (for tenant routes) req.tenant are all known.
 *
 * SECURITY: we log only the method, the path without its query string, the
 * status and the timing. Never request bodies, headers, tokens or passwords.
 *
 * Silent when NODE_ENV is "test" so test output stays readable.
 */

const createRequestLogger = ({ log = console.log, enabled } = {}) => (req, res, next) => {
  const isEnabled = enabled !== undefined ? enabled : process.env.NODE_ENV !== 'test';
  if (!isEnabled) return next();

  const startedAt = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number((process.hrtime.bigint() - startedAt) / 1000000n);
    const path = req.originalUrl.split('?')[0];
    const tenant = req.tenant ? req.tenant.subdomain : '-';
    log(`${new Date().toISOString()} ${tenant} ${req.method} ${path} ${res.statusCode} ${ms}ms`);
  });
  return next();
};

module.exports = createRequestLogger;
