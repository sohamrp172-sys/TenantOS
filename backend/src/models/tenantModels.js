/**
 * tenantModels.js  –  getTenantModel(connection, name)
 *
 * The ONLY way controllers should get a tenant-side model:
 *
 *   const User = getTenantModel(req.tenantDb, 'User');
 *   const users = await User.find();   // runs inside this tenant's DB only
 *
 * Why: models created with mongoose.model() use the default (master)
 * connection. If a controller used one by mistake, it could read data
 * outside the tenant. Building models on req.tenantDb removes that risk.
 *
 * To add a new tenant collection (Role, Invitation, ...), add its schema
 * to the `schemas` object below.
 */

const userSchema       = require('./tenant/userSchema');
const invitationSchema = require('./tenant/invitationSchema');

const schemas = {
  User:       userSchema,
  Invitation: invitationSchema,
};

const getTenantModel = (connection, name) => {
  if (!connection || typeof connection.model !== 'function') {
    throw new Error('getTenantModel needs a tenant DB connection (req.tenantDb)');
  }
  const schema = schemas[name];
  if (!schema) {
    throw new Error(`Unknown tenant model "${name}"`);
  }
  // Reuse the model if it was already compiled on this connection.
  return connection.models[name] || connection.model(name, schema);
};

module.exports = { getTenantModel };
