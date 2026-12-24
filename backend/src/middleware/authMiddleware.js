/**
 * authMiddleware.js  –  JWT verification + cross-tenant security lock
 *
 * Place this AFTER tenantResolver in every protected route:
 *
 *   router.get('/users', tenantResolver, authMiddleware, handler);
 *
 * What it does:
 *   1. Reads the Authorization: Bearer <token> header.
 *   2. Verifies the JWT signature with JWT_SECRET.
 *   3. Rejects missing, expired or tampered tokens with 401.
 *   4. CROSS-TENANT LOCK: compares req.user.tenantId with req.tenant._id.
 *      If they differ the request is blocked with 403.
 *      This is the mid-project security requirement:
 *        ABC user's token + XYZ subdomain → 403 Forbidden.
 *   5. Attaches req.user so downstream code knows who is calling.
 *
 * Token payload (from Member 3's login API):
 *   { id, email, role, tenantId }
 *
 * SECURITY: JWT_SECRET must be a long random string set in .env.
 * Never hardcode it and never send it to the browser.
 */

const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'No token provided. Send: Authorization: Bearer <token>',
    });
  }

  const token = authHeader.split(' ')[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    const isExpired = err.name === 'TokenExpiredError';
    return res.status(401).json({
      error: 'Unauthorized',
      message: isExpired ? 'Token has expired. Please log in again.' : 'Invalid token.',
    });
  }

  // Cross-tenant lock — the core of the mid-project security demo.
  // tenantResolver (which runs before this) sets req.tenant from the hostname.
  // The token carries the tenantId of the company the user logged into.
  // If those two do not match, the user is trying to access a company they
  // do not belong to. Block it immediately.
  if (
    req.tenant &&
    decoded.tenantId &&
    String(req.tenant._id) !== String(decoded.tenantId)
  ) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Cross-tenant access denied. Your token does not belong to this workspace.',
    });
  }

  req.user = decoded; // { id, email, role, tenantId }
  return next();
};

module.exports = authMiddleware;
