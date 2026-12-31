/**
 * invitationSchema.js  –  Tenant DB schema for invitations
 *
 * One document = one pending/accepted/cancelled/expired invitation.
 * Lives inside the tenant's own database so invitations are isolated
 * per company, just like users.
 */

const mongoose = require('mongoose');

const invitationSchema = new mongoose.Schema(
  {
    email: {
      type:     String,
      required: true,
      lowercase: true,
      trim:     true,
    },
    role: {
      type:     String,
      enum:     ['Admin', 'Manager', 'Viewer'],
      required: true,
    },
    token: {
      type:     String,
      required: true,
    },
    status: {
      type:    String,
      enum:    ['pending', 'accepted', 'cancelled', 'expired'],
      default: 'pending',
    },
    tenantId: {
      type:     mongoose.Schema.Types.ObjectId,
      required: true,
    },
    invitedBy: {
      type: String, // email of the user who sent the invitation
    },
    expiresAt: {
      type:     Date,
      required: true,
    },
  },
  { timestamps: true }
);

// Index for fast token lookups during accept flow
invitationSchema.index({ token: 1 });
invitationSchema.index({ tenantId: 1, status: 1 });

module.exports = invitationSchema;
