/**
 * authController.js  –  login and register (Member 1 integration)
 *
 * This brings Shobhit's auth logic into main so the mid-project demo works.
 * When Shobhit's branch is merged this file will be replaced by his version.
 *
 * Routes:
 *   POST /api/auth/register  – create a user inside the tenant's DB
 *   POST /api/auth/login     – verify credentials, return JWT
 *   GET  /api/auth/me        – return the logged-in user's profile
 */

const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { getTenantModel } = require('../models/tenantModels');

// ── Register ──────────────────────────────────────────────────────────────────
const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Bad Request', message: 'name, email and password are required.' });
    }

    const User = getTenantModel(req.tenantDb, 'User');
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: 'Conflict', message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name,
      email:    email.toLowerCase().trim(),
      password,                              // hashed by userSchema pre-save hook
      role:     role || 'Viewer',
      tenantId: req.tenant._id,
    });

    return res.status(201).json({
      message: 'User registered successfully.',
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

// ── Login ─────────────────────────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Bad Request', message: 'email and password are required.' });
    }

    const User = getTenantModel(req.tenantDb, 'User');

    // Find user — explicitly select password because userSchema hides it in toJSON
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized', message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Forbidden', message: 'Your account has been deactivated. Contact your admin.' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ error: 'Unauthorized', message: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role, tenantId: String(req.tenant._id) },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

// ── Me ────────────────────────────────────────────────────────────────────────
const me = (req, res) => {
  res.json({ id: req.user.id, email: req.user.email, role: req.user.role, tenantId: req.user.tenantId });
};

module.exports = { register, login, me };
