/**
 * userSchema.js  –  Tenant DB schema (NOT a model)
 *
 * This file exports only a schema. It is turned into a model on a specific
 * tenant's connection by getTenantModel(req.tenantDb, 'User').
 * That way the same User definition lives separately inside tenant_abc,
 * tenant_xyz, etc., and a query can only ever touch one tenant's users.
 *
 * Fields match Member 3's auth branch (name, email, password, role,
 * tenantId, isActive) so the login code can move over without changes.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['Admin', 'Manager', 'Viewer'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true, // unique inside THIS tenant's database
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, select: false }, // hidden from all queries by default; use .select('+password') in login
    role: { type: String, enum: ROLES, default: 'Viewer' },
    // The tenant's _id from the master DB. Auth middleware compares this
    // with req.tenant._id to block cross-tenant tokens.
    tenantId: { type: mongoose.Schema.Types.ObjectId, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Hash the password whenever it is created or changed.
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Never send the password hash back in an API response.
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = userSchema;
module.exports.ROLES = ROLES;
