/**
 * userRoutes.js  –  mounted at /api/users
 *
 * Every route here requires:
 *   1. tenantResolver  – identifies the company from the hostname
 *   2. authMiddleware  – verifies JWT and cross-tenant lock
 *   3. requireRole     – restricts by role where needed
 *
 * Route map:
 *   GET    /api/users          Admin, Manager  – list all users
 *   GET    /api/users/me       Any             – current user's profile
 *   GET    /api/users/:id      Admin, Manager  – get one user
 *   PATCH  /api/users/:id/role      Admin only – change role
 *   PATCH  /api/users/:id/status    Admin only – activate / deactivate
 *   DELETE /api/users/:id           Admin only – delete user
 */

const express        = require('express');
const tenantResolver = require('../middleware/tenantResolver');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole    = require('../middleware/roleMiddleware');
const {
  listUsers,
  getMe,
  getUser,
  updateRole,
  updateStatus,
  deleteUser,
} = require('../controllers/userController');

const router = express.Router();

// All user routes require a valid tenant and a valid JWT
router.use(tenantResolver, authMiddleware);

// Current user's own profile – must be before /:id so "me" isn't treated as an ID
router.get('/me', getMe);

// List all users (Admin or Manager)
router.get('/', requireRole('Admin', 'Manager'), listUsers);

// Get one user (Admin or Manager)
router.get('/:id', requireRole('Admin', 'Manager'), getUser);

// Change a user's role (Admin only)
router.patch('/:id/role', requireRole('Admin'), updateRole);

// Activate or deactivate a user (Admin only)
router.patch('/:id/status', requireRole('Admin'), updateStatus);

// Delete a user permanently (Admin only)
router.delete('/:id', requireRole('Admin'), deleteUser);

module.exports = router;
