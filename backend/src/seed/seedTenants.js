/**
 * seedTenants.js
 *
 * Run with:  npm run seed
 *
 * What it does:
 *   1. Connects to the master database (tenantos_master)
 *   2. Clears existing tenant records (safe for dev; remove in production)
 *   3. Inserts ABC Technologies and XYZ Solutions into the tenants collection
 *   4. Connects to each tenant's private database
 *   5. Inserts sample users and company settings in each tenant DB
 *   6. Disconnects and exits
 *
 * Passwords shown here are PLAIN TEXT for seed clarity only.
 * In production / Week 2, passwords are hashed with bcrypt before saving.
 */

require('dotenv').config();

const mongoose = require('mongoose');
const Tenant = require('../models/Tenant');
const connectMasterDb = require('../config/masterDb');
const { getConnection, closeAllConnections } = require('../services/dbConnectionManager');

// ── Tenant definitions ────────────────────────────────────────────────────────

const tenants = [
  {
    name: 'ABC Technologies',
    subdomain: 'abc',
    dbName: 'tenant_abc',
    status: 'active',
    branding: {
      logoUrl: 'https://placehold.co/120x40/2563EB/ffffff?text=ABC+Tech',
      primaryColor: '#2563EB',
      companyTagline: 'Engineering the Future',
    },
  },
  {
    name: 'XYZ Solutions',
    subdomain: 'xyz',
    dbName: 'tenant_xyz',
    status: 'active',
    branding: {
      logoUrl: 'https://placehold.co/120x40/16A34A/ffffff?text=XYZ+Solutions',
      primaryColor: '#16A34A',
      companyTagline: 'Solving Tomorrow, Today',
    },
  },
  {
    name: 'Infotact Solutions',
    subdomain: 'infotact',
    dbName: 'tenant_infotact',
    status: 'inactive', // ← demonstrates inactive tenant rejection
    branding: {
      logoUrl: 'https://placehold.co/120x40/6B7280/ffffff?text=Infotact',
      primaryColor: '#6B7280',
      companyTagline: 'Information in Action',
    },
  },
];

// ── Per-tenant seed data ──────────────────────────────────────────────────────
// Plain-text passwords here are ONLY for seeding.
// Week 2 adds bcrypt hashing to the auth system.

const tenantSeedData = {
  tenant_abc: {
    users: [
      {
        name: 'Alice Admin',
        email: 'alice@abc.com',
        passwordHash: 'placeholder_hash_alice', // replaced with bcrypt in Week 2
        role: 'admin',
      },
      {
        name: 'Bob Developer',
        email: 'bob@abc.com',
        passwordHash: 'placeholder_hash_bob',
        role: 'member',
      },
    ],
    companySettings: {
      companyName: 'ABC Technologies',
      industry: 'Software',
      timezone: 'America/New_York',
      maxUsers: 50,
    },
  },
  tenant_xyz: {
    users: [
      {
        name: 'Carol CEO',
        email: 'carol@xyz.com',
        passwordHash: 'placeholder_hash_carol',
        role: 'admin',
      },
      {
        name: 'Dave Designer',
        email: 'dave@xyz.com',
        passwordHash: 'placeholder_hash_dave',
        role: 'member',
      },
    ],
    companySettings: {
      companyName: 'XYZ Solutions',
      industry: 'Consulting',
      timezone: 'Europe/London',
      maxUsers: 30,
    },
  },
};

// ── Seed functions ────────────────────────────────────────────────────────────

const seedMasterDb = async () => {
  console.log('\n📋 Seeding master database…');

  // Remove all existing tenant records (dev convenience)
  await Tenant.deleteMany({});
  console.log('   Cleared existing tenants');

  // Insert new records
  const created = await Tenant.insertMany(tenants);
  created.forEach((t) =>
    console.log(`   ✅ Created tenant: ${t.name} (${t.subdomain}) → ${t.dbName}`)
  );
};

const seedTenantDb = async (dbName, data) => {
  console.log(`\n🗄️  Seeding tenant database: ${dbName}…`);

  const conn = await getConnection(dbName);

  // ── Users collection ────────────────────────────────────────────────────────
  // Define a minimal schema inline – the full User model lives in Week 2
  const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    passwordHash: String,
    role: String,
    createdAt: { type: Date, default: Date.now },
  });

  // conn.models.User checks if the model already exists on THIS connection
  // to avoid "Cannot overwrite model once compiled" errors
  const User = conn.models.User || conn.model('User', userSchema);

  await User.deleteMany({});
  await User.insertMany(data.users);
  console.log(`   ✅ Seeded ${data.users.length} user(s) into ${dbName}`);

  // ── Company settings collection ─────────────────────────────────────────────
  const settingsSchema = new mongoose.Schema({
    companyName: String,
    industry: String,
    timezone: String,
    maxUsers: Number,
    updatedAt: { type: Date, default: Date.now },
  });

  const CompanySettings =
    conn.models.CompanySettings || conn.model('CompanySettings', settingsSchema);

  await CompanySettings.deleteMany({});
  await CompanySettings.create(data.companySettings);
  console.log(`   ✅ Seeded company settings into ${dbName}`);
};

// ── Main ──────────────────────────────────────────────────────────────────────

const run = async () => {
  try {
    await connectMasterDb();

    // Seed the master DB
    await seedMasterDb();

    // Seed each active tenant's private DB
    for (const [dbName, data] of Object.entries(tenantSeedData)) {
      await seedTenantDb(dbName, data);
    }

    console.log('\n🎉 Seed complete!\n');
  } catch (err) {
    console.error('\n❌ Seed failed:', err.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    await closeAllConnections();
    process.exit(0);
  }
};

run();
