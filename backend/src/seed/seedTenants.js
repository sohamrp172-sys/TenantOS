/**
 * seedTenants.js  –  run with:  npm run seed
 *
 * Creates predictable demo data for local development and demos:
 *   Master DB (tenantos_master): ABC (active), XYZ (active), Infotact (inactive)
 *   tenant_abc / tenant_xyz:     an Admin, a Manager and a Viewer each
 *
 * WARNING: this deletes existing tenants and users first. Use it on a local
 * or demo database only, never on real data.
 *
 * Demo password for every seeded user: Password123!  (hashed with bcrypt)
 * Emails use example.com, so no real personal data.
 */

require('dotenv').config();

const mongoose = require('mongoose');
const Tenant = require('../models/Tenant');
const connectMasterDb = require('../config/masterDb');
const { getTenantModel } = require('../models/tenantModels');
const { getConnection, closeAllConnections } = require('../services/dbConnectionManager');

const DEMO_PASSWORD = 'Password123!';

const tenants = [
  {
    name: 'ABC Technologies',
    subdomain: 'abc',
    dbName: 'tenant_abc',
    status: 'active',
    branding: {
      logoUrl: 'https://placehold.co/160x48/2563EB/ffffff?text=ABC+Tech',
      primaryColor: '#2563EB',
      companyTagline: 'Engineering the Future',
    },
    users: [
      { name: 'Alice Admin', email: 'alice@abc.example.com', role: 'Admin' },
      { name: 'Mark Manager', email: 'mark@abc.example.com', role: 'Manager' },
      { name: 'Bob Viewer', email: 'bob@abc.example.com', role: 'Viewer' },
    ],
  },
  {
    name: 'XYZ Solutions',
    subdomain: 'xyz',
    dbName: 'tenant_xyz',
    status: 'active',
    branding: {
      logoUrl: 'https://placehold.co/160x48/16A34A/ffffff?text=XYZ+Solutions',
      primaryColor: '#16A34A',
      companyTagline: 'Solving Tomorrow, Today',
    },
    users: [
      { name: 'Carol Admin', email: 'carol@xyz.example.com', role: 'Admin' },
      { name: 'Mina Manager', email: 'mina@xyz.example.com', role: 'Manager' },
      { name: 'Dave Viewer', email: 'dave@xyz.example.com', role: 'Viewer' },
    ],
  },
  {
    name: 'Infotact Solutions',
    subdomain: 'infotact',
    dbName: 'tenant_infotact',
    status: 'inactive', // used to test the 403 "Tenant Inactive" response
    branding: { primaryColor: '#6B7280', companyTagline: 'Information in Action' },
    users: [],
  },
];

const run = async () => {
  let exitCode = 0;
  try {
    await connectMasterDb();

    console.log('\n📋 Seeding master database…');
    await Tenant.deleteMany({});

    for (const { users, ...tenantData } of tenants) {
      const tenant = await Tenant.create(tenantData);
      console.log(`   ✅ ${tenant.name} (${tenant.subdomain}) → ${tenant.dbName} [${tenant.status}]`);

      if (users.length === 0) continue;

      const User = getTenantModel(await getConnection(tenant.dbName), 'User');
      await User.deleteMany({});
      await User.init();
      for (const user of users) {
        // create() (not insertMany) so the pre-save hook hashes each password
        await User.create({ ...user, password: DEMO_PASSWORD, tenantId: tenant._id });
      }
      console.log(`      👥 ${users.length} users in ${tenant.dbName}`);
    }

    console.log(`\n🎉 Seed complete. Demo password for all users: ${DEMO_PASSWORD}\n`);
  } catch (error) {
    console.error('\n❌ Seed failed:', error.message);
    exitCode = 1;
  } finally {
    await closeAllConnections();
    await mongoose.disconnect();
    process.exit(exitCode);
  }
};

run();
