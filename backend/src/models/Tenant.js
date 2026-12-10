/**
 * Tenant.js  –  Master DB model
 *
 * This schema lives in the master database (tenantos_master).
 * One document = one company (tenant) registered on TenantOS.
 *
 * Fields:
 *   name        – human-readable company name, e.g. "ABC Technologies"
 *   subdomain   – the URL prefix, e.g. "abc"  → abc.localhost
 *   dbName      – the MongoDB database name for this tenant, e.g. "tenant_abc"
 *   status      – "active" or "inactive"; inactive tenants are blocked
 *   branding    – logo URL and primary color shown in the React frontend
 *   createdAt   – auto-managed by Mongoose timestamps option
 */

const mongoose = require('mongoose');

const brandingSchema = new mongoose.Schema(
  {
    logoUrl: {
      type: String,
      default: '', // empty string = use the default TenantOS logo
    },
    primaryColor: {
      type: String,
      default: '#2563EB', // blue – safe fallback
      match: [/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, 'primaryColor must be a valid hex color'],
    },
    companyTagline: {
      type: String,
      default: '',
    },
  },
  { _id: false } // branding is embedded, it doesn't need its own _id
);

const tenantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tenant name is required'],
      trim: true,
    },
    subdomain: {
      type: String,
      required: [true, 'Subdomain is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-z0-9-]+$/,
        'Subdomain may only contain lowercase letters, numbers, and hyphens',
      ],
    },
    dbName: {
      type: String,
      required: [true, 'Database name is required'],
      unique: true,
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'inactive'],
        message: 'Status must be either "active" or "inactive"',
      },
      default: 'active',
    },
    branding: {
      type: brandingSchema,
      default: () => ({}), // creates a branding object with defaults
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt automatically
    collection: 'tenants', // explicit collection name in master DB
  }
);

// Index on subdomain for fast lookups in the resolver middleware
// (unique:true already creates an index; this adds an explicit one for clarity)
// tenantSchema.index({ subdomain: 1 }); -- removed to avoid duplicate index warning

const Tenant = mongoose.model('Tenant', tenantSchema);

module.exports = Tenant;
