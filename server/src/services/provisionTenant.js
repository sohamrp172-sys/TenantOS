    const { Types } = require('mongoose');
const Tenant = require('../models/Tenant');
const { getTenantDb } = require('../db/tenantConnection');

module.exports = async function provisionTenant(name, subdomain) {
  // 1. add the company to the register with a unique database name
  const tenant = await Tenant.create({
    subdomain, dbName: `tenant_${new Types.ObjectId()}`, branding: { name },
  });

  // 2. set up its database and indexes
  const db = getTenantDb(tenant);
  await Promise.all(Object.values(db.models).map((m) => m.init()));

  // 3. add the three roles
  await db.model('Role').insertMany([
    { name: 'Admin', permissions: ['*'] },
    { name: 'Manager', permissions: ['users:read', 'users:invite'] },
    { name: 'Viewer', permissions: ['users:read'] },
  ]);

  // 4. mark it ready
  tenant.status = 'active';
  return tenant.save();
};