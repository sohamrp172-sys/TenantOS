/**
 * invitationController.js  –  Invitation system (Week 3)
 *
 * Invitations let Admins and Managers add new users without
 * requiring them to self-register. Flow:
 *
 *   1. Admin/Manager calls POST /api/invitations with { email, role }
 *   2. Server creates an invitation record with a unique token (expires 7 days)
 *   3. In production the token would be emailed. For now it is returned
 *      in the response so the demo works without an email service.
 *   4. Invitee calls POST /api/invitations/accept with { token, name, password }
 *   5. Server verifies token, creates the user, marks invitation as accepted.
 *
 * Routes (mounted at /api/invitations):
 *   GET    /           → list invitations (Admin, Manager)
 *   POST   /           → send invitation (Admin, Manager)
 *   DELETE /:id        → cancel invitation (Admin only)
 *   POST   /accept     → accept invitation and create account (public)
 */

const crypto         = require('crypto');
const { getTenantModel } = require('../models/tenantModels');
const invitationSchema   = require('../models/tenant/invitationSchema');
const mongoose = require('mongoose');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getInvitationModel = (tenantDb) => {
  return tenantDb.models['Invitation'] ||
    tenantDb.model('Invitation', invitationSchema);
};

// ── GET /api/invitations ──────────────────────────────────────────────────────
const listInvitations = async (req, res) => {
  try {
    const Invitation = getInvitationModel(req.tenantDb);
    const filter = { tenantId: req.tenant._id };

    if (req.query.status) filter.status = req.query.status;

    const invitations = await Invitation.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      count: invitations.length,
      invitations: invitations.map((inv) => ({
        id:        inv._id,
        email:     inv.email,
        role:      inv.role,
        status:    inv.status,
        invitedBy: inv.invitedBy,
        expiresAt: inv.expiresAt,
        createdAt: inv.createdAt,
      })),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

// ── POST /api/invitations ─────────────────────────────────────────────────────
const sendInvitation = async (req, res) => {
  try {
    const { email, role } = req.body;
    const VALID_ROLES = ['Admin', 'Manager', 'Viewer'];

    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Bad Request', message: 'email is required.' });
    }
    if (!role || !VALID_ROLES.includes(role)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: `role must be one of: ${VALID_ROLES.join(', ')}.`,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const User       = getTenantModel(req.tenantDb, 'User');
    const Invitation = getInvitationModel(req.tenantDb);

    // Check user does not already exist
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'A user with this email already exists in this workspace.',
      });
    }

    // Cancel any pending invitation for the same email
    await Invitation.updateMany(
      { email: normalizedEmail, tenantId: req.tenant._id, status: 'pending' },
      { status: 'cancelled' }
    );

    // Create new invitation with a 32-byte random token
    const token     = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const invitation = await Invitation.create({
      email:     normalizedEmail,
      role,
      token,
      expiresAt,
      tenantId:  req.tenant._id,
      invitedBy: req.user.email,
      status:    'pending',
    });

    // In production: send email with the accept link containing the token.
    // For demo: return the token directly in the response.
    return res.status(201).json({
      message:   'Invitation created.',
      invitation: {
        id:        invitation._id,
        email:     invitation.email,
        role:      invitation.role,
        status:    invitation.status,
        expiresAt: invitation.expiresAt,
        // Token returned for demo — in production this would be emailed only
        acceptUrl: `/invite/accept?token=${token}`,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

// ── DELETE /api/invitations/:id ───────────────────────────────────────────────
const cancelInvitation = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Invalid invitation ID.' });
    }

    const Invitation = getInvitationModel(req.tenantDb);
    const invitation = await Invitation.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenant._id, status: 'pending' },
      { status: 'cancelled' },
      { new: true }
    ).lean();

    if (!invitation) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Pending invitation not found.',
      });
    }

    return res.status(200).json({ message: 'Invitation cancelled.' });
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

// ── POST /api/invitations/accept ──────────────────────────────────────────────
const acceptInvitation = async (req, res) => {
  try {
    const { token, name, password } = req.body;

    if (!token || !name || !password) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'token, name and password are all required.',
      });
    }
    if (password.length < 8) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Password must be at least 8 characters.',
      });
    }

    const Invitation = getInvitationModel(req.tenantDb);
    const invitation = await Invitation.findOne({
      token,
      tenantId: req.tenant._id,
      status:   'pending',
    });

    if (!invitation) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Invitation not found or already used.',
      });
    }

    if (invitation.expiresAt < new Date()) {
      invitation.status = 'expired';
      await invitation.save();
      return res.status(410).json({
        error: 'Gone',
        message: 'This invitation has expired. Ask your admin to resend it.',
      });
    }

    // Create the user
    const User = getTenantModel(req.tenantDb, 'User');
    const existing = await User.findOne({ email: invitation.email });
    if (existing) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name:     name.trim(),
      email:    invitation.email,
      password,
      role:     invitation.role,
      tenantId: req.tenant._id,
    });

    invitation.status = 'accepted';
    await invitation.save();

    return res.status(201).json({
      message: 'Account created successfully. You can now log in.',
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server Error', message: err.message });
  }
};

module.exports = { listInvitations, sendInvitation, cancelInvitation, acceptInvitation };
