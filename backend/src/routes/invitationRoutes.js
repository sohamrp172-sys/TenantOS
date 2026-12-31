/**
 * invitationRoutes.js  –  mounted at /api/invitations
 *
 * Protected routes require tenantResolver + authMiddleware.
 * The accept route is public (anyone with the token can accept).
 *
 * Route map:
 *   GET    /api/invitations         Admin, Manager  – list invitations
 *   POST   /api/invitations         Admin, Manager  – send invitation
 *   DELETE /api/invitations/:id     Admin only      – cancel invitation
 *   POST   /api/invitations/accept  Public          – accept and create account
 */

const express            = require('express');
const tenantResolver     = require('../middleware/tenantResolver');
const authMiddleware     = require('../middleware/authMiddleware');
const requireRole        = require('../middleware/roleMiddleware');
const {
  listInvitations,
  sendInvitation,
  cancelInvitation,
  acceptInvitation,
} = require('../controllers/invitationController');

const router = express.Router();

// Public – accept route does not need auth (the token IS the auth)
router.post('/accept', tenantResolver, acceptInvitation);

// All other routes require a valid JWT
router.use(tenantResolver, authMiddleware);

router.get('/',     requireRole('Admin', 'Manager'), listInvitations);
router.post('/',    requireRole('Admin', 'Manager'), sendInvitation);
router.delete('/:id', requireRole('Admin'), cancelInvitation);

module.exports = router;
