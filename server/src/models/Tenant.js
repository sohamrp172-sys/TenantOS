const { Schema } = require('mongoose');
const master = require('../db/master');

const tenantSchema = new Schema({
  // the "company-a" in company-a.tenantos.com
  subdomain: { type: String, required: true, unique: true, lowercase: true, match: /^[a-z0-9-]+$/ },
  // which database belongs to this company (cannot be changed later)
  dbName: { type: String, required: true, unique: true, immutable: true },
  status: { type: String, enum: ['provisioning', 'active', 'suspended'], default: 'provisioning' },
  // used by the frontend for logo and colors
  branding: { name: String, logoUrl: String, primaryColor: String },
}, { timestamps: true });

module.exports = master.model('Tenant', tenantSchema);