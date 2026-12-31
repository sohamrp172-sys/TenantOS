/**
 * userController.js  –  User Management APIs (Week 3)
 *
 * All routes run after tenantResolver + authMiddleware, so req.tenant,
 * req.tenantDb and req.user are always set.
 *
 * Routes (mounted at /api/users):
 *   GET    /             → list all users in the tenant (Admin, Manager)
 *   GET    /:id          → get one user's profile (Admin, Manager)
 *   PATCH  /:id/role     → change a user's role (Admin only)
 *   PATCH  /:id/status   → activate or deactivate a user (Admin only)
 *   DELETE /:id          → permanently delete a user (Admin only)
 *   GET    /me           → current user's own profile (any role)
 */

const { getTenantModel } = require('../models/tenantModels');
const mongoose = require('mongoose');

// ── helpers ──────────────────────────────────────────────────────────────────

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const safeUser = (user) => ({
  id:        user._id,
  name:      user.name,
  email:     user.email,
  role:      user.role,
  isActive:  user.isActive,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// ── GET /api/users ────────────────────────────────────────────────────────────
const listUsers = async (req, res) => {
  try {
    const User = getTenantModel(req.tenantDb, 'User');

    // Optional filters: ?role=Admin&isActive=true&search=alice
    const filter = { tenantId: req.tenant._id };

    if (req.query.role)     filter.role = req.query.role;
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }

    let users = await User.find(filter).sort({ createdAt: -1 }).lean();

    // Simple name/email search
    if (req.query.search) {
      const q = req.query.search.toLowerCase();
      users = users.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
      );
    }

    return res.status(200).json({
      count: users.length,
      users: users.map(safeUser),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

// ── GET /api/users/me ─────────────────────────────────────────────────────────
const getMe = async (req, res) => {
  try {
    const User = getTenantModel(req.tenantDb, 'User');
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(404).json({ error: 'Not Found', message: 'User not found.' });
    }
    return res.status(200).json(safeUser(user));
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

// ── GET /api/users/:id ────────────────────────────────────────────────────────
const getUser = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Invalid user ID.' });
    }
    const User = getTenantModel(req.tenantDb, 'User');
    const user = await User.findOne({ _id: req.params.id, tenantId: req.tenant._id }).lean();
    if (!user) {
      return res.status(404).json({ error: 'Not Found', message: 'User not found.' });
    }
    return res.status(200).json(safeUser(user));
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

// ── PATCH /api/users/:id/role ─────────────────────────────────────────────────
const updateRole = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Invalid user ID.' });
    }

    const { role } = req.body;
    const VALID_ROLES = ['Admin', 'Manager', 'Viewer'];
    if (!role || !VALID_ROLES.includes(role)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: `role must be one of: ${VALID_ROLES.join(', ')}.`,
      });
    }

    // Prevent an Admin from demoting themselves
    if (String(req.params.id) === String(req.user.id)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'You cannot change your own role.',
      });
    }

    const User = getTenantModel(req.tenantDb, 'User');
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      { role },
      { new: true }
    ).lean();

    if (!user) {
      return res.status(404).json({ error: 'Not Found', message: 'User not found.' });
    }

    return res.status(200).json({ message: 'Role updated.', user: safeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

// ── PATCH /api/users/:id/status ───────────────────────────────────────────────
const updateStatus = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Invalid user ID.' });
    }

    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'isActive must be true or false.',
      });
    }

    // Prevent an Admin from deactivating themselves
    if (String(req.params.id) === String(req.user.id)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'You cannot change your own active status.',
      });
    }

    const User = getTenantModel(req.tenantDb, 'User');
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id },
      { isActive },
      { new: true }
    ).lean();

    if (!user) {
      return res.status(404).json({ error: 'Not Found', message: 'User not found.' });
    }

    return res.status(200).json({
      message: `User ${isActive ? 'activated' : 'deactivated'}.`,
      user: safeUser(user),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

// ── DELETE /api/users/:id ─────────────────────────────────────────────────────
const deleteUser = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Invalid user ID.' });
    }

    // Prevent self-deletion
    if (String(req.params.id) === String(req.user.id)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'You cannot delete your own account.',
      });
    }

    const User = getTenantModel(req.tenantDb, 'User');
    const user = await User.findOneAndDelete({
      _id: req.params.id,
      tenantId: req.tenant._id,
    }).lean();

    if (!user) {
      return res.status(404).json({ error: 'Not Found', message: 'User not found.' });
    }

    return res.status(200).json({ message: 'User deleted.', id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

module.exports = { listUsers, getMe, getUser, updateRole, updateStatus, deleteUser };
