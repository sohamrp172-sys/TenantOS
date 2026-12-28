require('dotenv').config();
const master = require('../src/db/master');
const Tenant = require('../src/models/Tenant');
const { getTenantDb } = require('../src/db/tenantConnection');
const provisionTenant = require('../src/services/provisionTenant');

async function main() {
  for (const [name, sub] of [['Company A', 'company-a'], ['Company B', 'company-b']]) {
    if (await Tenant.exists({ subdomain: sub })) continue; // already created
    const db = getTenantDb(await provisionTenant(name, sub));
    const admin = await db.model('Role').findOne({ name: 'Admin' });
    await db.model('User').create({ email: `admin@${sub}.com`, roleId: admin._id });
  }
  console.log('Seed done');
}

main().catch(console.error).finally(() => master.close());