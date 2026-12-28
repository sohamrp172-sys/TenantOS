const { Schema } = require('mongoose');
const master = require('./master');

// The collections every company gets in its own database
const schemas = {
  User: new Schema({
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, select: false }, // hidden from normal queries
    roleId: { type: Schema.Types.ObjectId, ref: 'Role' },
  }),
  Role: new Schema({
    name: { type: String, required: true, unique: true },
    permissions: [String], // e.g. "billing:edit"
  }),
};

function getTenantDb(tenant) {
  // no company means no database access
  if (!tenant?.dbName) throw new Error('Tenant context missing');

  // switch database, but reuse the same connection pool
  const db = master.useDb(tenant.dbName, { useCache: true });

  for (const [name, schema] of Object.entries(schemas)) {
    if (!db.models[name]) db.model(name, schema);
  }
  return db;
}

module.exports = { getTenantDb };