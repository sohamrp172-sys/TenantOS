/**
 * authRoutes.js  –  mounted at /api/auth
 *
 *   POST /api/auth/register  → create user in tenant DB
 *   POST /api/auth/login     → verify credentials, return JWT
 *   GET  /api/auth/me        → current user profile (protected)
 */

const express = require('express');
const { register, login, me } = require('../controllers/authController');
const tenantResolver  = require('../middleware/tenantResolver');
const authMiddleware  = require('../middleware/authMiddleware');

const router = express.Router();

// All auth routes need a tenant context
router.post('/register', tenantResolver, register);
router.post('/login',    tenantResolver, login);
router.get('/me',        tenantResolver, authMiddleware, me);

module.exports = router;
