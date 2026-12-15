/**
 * tenantProvisioning.js  –  Company sign-up logic (Member 1, Day 5)
 *
 * registerTenant() does three things:
 *   1. Validates the sign-up form.
 *   2. Creates the tenant record in the master DB with its own dbName
 *      ("acme-corp" → "tenant_acme_corp").
 *   3. Creates the first Admin user inside that new tenant database.
 *
 * If step 3 fails, step 2 is undone, so we never leave a half-created
 * company behind.
 */

const Tenant = require('../models/Tenant');
const { getTenantModel } = require('../models/tenantModels');
const { getConnection } = require('./dbConnectionManager');

const SUBDOMAIN_PATTERN = /^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])$/; // 3–30 chars
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESERVED_SUBDOMAINS = ['www', 'api', 'app', 'admin', 'mail', 'localhost', 'tenantos'];

class ProvisioningError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const asText = (value) => (typeof value === 'string' ? value.trim() : '');

const validateRegistration = (body = {}) => {
  const input = {
    companyName: asText(body.companyName),
    subdomain: asText(body.subdomain).toLowerCase(),
    adminName: asText(body.adminName),
    adminEmail: asText(body.adminEmail).toLowerCase(),
    password: typeof body.password === 'string' ? body.password : '',
  };

  const errors = {};
  if (input.companyName.length < 2 || input.companyName.length > 100) {
    errors.companyName = 'Company name must be 2–100 characters.';
  }
  if (!SUBDOMAIN_PATTERN.test(input.subdomain)) {
    errors.subdomain =
      'Subdomain must be 3–30 characters: lowercase letters, numbers and hyphens, not starting or ending with a hyphen.';
  } else if (RESERVED_SUBDOMAINS.includes(input.subdomain)) {
    errors.subdomain = `"${input.subdomain}" is reserved. Choose another subdomain.`;
  }
  if (input.adminName.length < 2 || input.adminName.length > 100) {
    errors.adminName = 'Admin name must be 2–100 characters.';
  }
  if (!EMAIL_PATTERN.test(input.adminEmail)) {
    errors.adminEmail = 'Enter a valid admin email address.';
  }
  if (input.password.length < 8 || input.password.length > 128) {
    errors.password = 'Password must be 8–128 characters.';
  }

  if (Object.keys(errors).length > 0) {
    throw new ProvisioningError(400, 'Invalid registration details.', errors);
  }
  return input;
};

const toDbName = (subdomain) => `tenant_${subdomain.replace(/-/g, '_')}`;

const registerTenant = async (body) => {
  const input = validateRegistration(body);
  const dbName = toDbName(input.subdomain);

  const taken = await Tenant.exists({ $or: [{ subdomain: input.subdomain }, { dbName }] });
  if (taken) {
    throw new ProvisioningError(409, `The subdomain "${input.subdomain}" is already taken.`);
  }

  let tenant;
  try {
    tenant = await Tenant.create({
      name: input.companyName,
      subdomain: input.subdomain,
      dbName,
      status: 'active',
    });
  } catch (error) {
    if (error.code === 11000) {
      // Another sign-up grabbed the same subdomain at the same moment.
      throw new ProvisioningError(409, `The subdomain "${input.subdomain}" is already taken.`);
    }
    throw error;
  }

  try {
    const tenantDb = await getConnection(dbName);
    const User = getTenantModel(tenantDb, 'User');
    await User.init(); // build the unique email index before the first insert
    const admin = await User.create({
      name: input.adminName,
      email: input.adminEmail,
      password: input.password, // hashed by the schema's pre-save hook
      role: 'Admin',
      tenantId: tenant._id,
    });

    return {
      tenant: { id: tenant._id, name: tenant.name, subdomain: tenant.subdomain, status: tenant.status },
      admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
    };
  } catch (error) {
    // Roll back the master record so the subdomain can be used again.
    await Tenant.deleteOne({ _id: tenant._id }).catch(() => {});
    throw error;
  }
};

module.exports = { registerTenant, validateRegistration, toDbName, ProvisioningError };
