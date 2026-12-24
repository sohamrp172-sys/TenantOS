/**
 * roleMiddleware.js  –  role-based access control guard
 *
 * Use after authMiddleware:
 *
 *   router.delete('/users/:id',
 *     tenantResolver, authMiddleware, requireRole('Admin', 'Manager'), handler);
 *
 * Returns 403 if the logged-in user's role is not in the allowed list.
 * Returns 401 if authMiddleware has not run yet (req.user is missing).
 */

const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized', message: 'Authentication required.' });
  }
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      error: 'Forbidden',
      message: `This action requires one of these roles: ${allowedRoles.join(', ')}.`,
    });
  }
  return next();
};

module.exports = requireRole;
