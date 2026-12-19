/**
 * api.test.js  –  Member 1 acceptance tests for Weeks 1–2
 *
 * Uses a real (temporary, in-memory) MongoDB, so these tests prove actual
 * database isolation, not mocks. Run with:  npm test
 */

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;
let app;
let Tenant;
let tenantResolver;
let getTenantModel;
let dbManager;
let abc;
let xyz;

before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MASTER_DB_URI = mongod.getUri();
  process.env.NODE_ENV = 'test';
  process.env.REGISTER_RATE_LIMIT_MAX = '1000'; // the limiter itself is tested in middleware.test.js
  await mongoose.connect(process.env.MASTER_DB_URI, { dbName: 'tenantos_master' });

  app = require('../app');
  Tenant = require('../models/Tenant');
  tenantResolver = require('../middleware/tenantResolver');
  ({ getTenantModel } = require('../models/tenantModels'));
  dbManager = require('../services/dbConnectionManager');

  abc = await Tenant.create({
    name: 'ABC Technologies', subdomain: 'abc', dbName: 'tenant_abc', status: 'active',
    branding: { logoUrl: 'https://placehold.co/160x48?text=ABC', primaryColor: '#2563EB' },
  });
  xyz = await Tenant.create({
    name: 'XYZ Solutions', subdomain: 'xyz', dbName: 'tenant_xyz', status: 'active',
    branding: { logoUrl: 'https://placehold.co/160x48?text=XYZ', primaryColor: '#16A34A' },
  });
  await Tenant.create({ name: 'Infotact Solutions', subdomain: 'infotact', dbName: 'tenant_infotact', status: 'inactive' });

  const AbcUser = getTenantModel(await dbManager.getConnection('tenant_abc'), 'User');
  const XyzUser = getTenantModel(await dbManager.getConnection('tenant_xyz'), 'User');
  await AbcUser.create({ name: 'Alice', email: 'alice@abc.example.com', password: 'Password123!', role: 'Admin', tenantId: abc._id });
  await XyzUser.create({ name: 'Carol', email: 'carol@xyz.example.com', password: 'Password123!', role: 'Admin', tenantId: xyz._id });
});

after(async () => {
  await dbManager.closeAllConnections();
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Day 2 – health check', () => {
  test('GET /api/health → 200 { status: "OK" } without a tenant', async () => {
    const res = await request(app).get('/api/health').set('Host', 'localhost');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'OK');
  });
});

describe('Days 3–4, 9 – tenant resolution & branding', () => {
  test('abc.localhost → ABC Technologies, blue', async () => {
    const res = await request(app).get('/api/tenants/branding').set('Host', 'abc.localhost');
    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'ABC Technologies');
    assert.equal(res.body.branding.primaryColor, '#2563EB');
  });

  test('xyz.localhost → XYZ Solutions, green', async () => {
    const res = await request(app).get('/api/tenants/branding').set('Host', 'xyz.localhost');
    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'XYZ Solutions');
    assert.equal(res.body.branding.primaryColor, '#16A34A');
  });

  test('/api/tenant/info alias still works for the current frontend', async () => {
    const res = await request(app).get('/api/tenant/info').set('Host', 'abc.localhost');
    assert.equal(res.status, 200);
    assert.equal(res.body.subdomain, 'abc');
  });

  test('response never exposes dbName or _id', async () => {
    const res = await request(app).get('/api/tenants/branding').set('Host', 'abc.localhost');
    assert.ok(!('dbName' in res.body));
    assert.ok(!('_id' in res.body));
  });

  test('unknown subdomain → 404', async () => {
    const res = await request(app).get('/api/tenants/branding').set('Host', 'ghost.localhost');
    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Tenant Not Found');
  });

  test('inactive tenant → 403', async () => {
    const res = await request(app).get('/api/tenants/branding').set('Host', 'infotact.localhost');
    assert.equal(res.status, 403);
    assert.equal(res.body.error, 'Tenant Inactive');
  });

  test('plain localhost with no tenant → 400', async () => {
    const res = await request(app).get('/api/tenants/branding').set('Host', 'localhost');
    assert.equal(res.status, 400);
  });

  test('x-tenant-id header works on localhost in development', async () => {
    const res = await request(app).get('/api/tenants/branding').set('Host', 'localhost').set('x-tenant-id', 'xyz');
    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'XYZ Solutions');
  });

  test('x-tenant-id header is ignored in production', async () => {
    process.env.NODE_ENV = 'production';
    try {
      const res = await request(app).get('/api/tenants/branding').set('Host', 'localhost').set('x-tenant-id', 'xyz');
      assert.equal(res.status, 400);
    } finally {
      process.env.NODE_ENV = 'test';
    }
  });

  test('subdomain wins over a conflicting x-tenant-id header', async () => {
    const res = await request(app).get('/api/tenants/branding').set('Host', 'abc.localhost').set('x-tenant-id', 'xyz');
    assert.equal(res.body.name, 'ABC Technologies');
  });

  test('unknown /api route on a valid tenant → 404, without a tenant → 400', async () => {
    assert.equal((await request(app).get('/api/nope').set('Host', 'abc.localhost')).status, 404);
    assert.equal((await request(app).get('/api/nope').set('Host', 'localhost')).status, 400);
  });
});

describe('Days 8 & 10 – req.tenantDb and data isolation', () => {
  // A tiny app that runs the real middleware, then reads users from req.tenantDb.
  // Built lazily: tenantResolver is only loaded once before() has run.
  let probe;
  const getProbe = () => {
    if (!probe) {
      probe = express();
      probe.get('/users', tenantResolver, async (req, res) => {
        const User = getTenantModel(req.tenantDb, 'User');
        const users = await User.find().lean();
        res.json({ db: req.tenantDb.name, emails: users.map((u) => u.email) });
      });
    }
    return probe;
  };

  test('ABC request uses tenant_abc and sees only ABC users', async () => {
    const res = await request(getProbe()).get('/users').set('Host', 'abc.localhost');
    assert.equal(res.body.db, 'tenant_abc');
    assert.deepEqual(res.body.emails, ['alice@abc.example.com']);
  });

  test('XYZ request uses tenant_xyz and sees only XYZ users', async () => {
    const res = await request(getProbe()).get('/users').set('Host', 'xyz.localhost');
    assert.equal(res.body.db, 'tenant_xyz');
    assert.deepEqual(res.body.emails, ['carol@xyz.example.com']);
  });

  test('connections are reused, including concurrent first requests', async () => {
    const first = await dbManager.getConnection('tenant_abc');
    const second = await dbManager.getConnection('tenant_abc');
    assert.equal(first, second);

    const [a, b, c] = await Promise.all([
      dbManager.getConnection('tenant_fresh'),
      dbManager.getConnection('tenant_fresh'),
      dbManager.getConnection('tenant_fresh'),
    ]);
    assert.ok(a === b && b === c);
  });

  test('getConnection rejects database names not shaped like tenant_*', async () => {
    await assert.rejects(dbManager.getConnection('tenantos_master'));
    await assert.rejects(dbManager.getConnection('admin'));
  });

  test('getTenantModel refuses to run without a tenant connection', () => {
    assert.throws(() => getTenantModel(undefined, 'User'));
  });
});

describe('Day 5 – POST /api/tenants/register', () => {
  const validBody = {
    companyName: 'New Co',
    subdomain: 'new-co',
    adminName: 'Nina Admin',
    adminEmail: 'Nina@NewCo.example.com',
    password: 'SuperSecret1',
  };

  test('creates the tenant and its first Admin in a separate database', async () => {
    const res = await request(app).post('/api/tenants/register').send(validBody);
    assert.equal(res.status, 201);
    assert.equal(res.body.tenant.subdomain, 'new-co');
    assert.equal(res.body.admin.role, 'Admin');
    assert.equal(res.body.admin.email, 'nina@newco.example.com');
    assert.ok(!JSON.stringify(res.body).includes('dbName'));
    assert.ok(!JSON.stringify(res.body).includes('SuperSecret1'));

    const record = await Tenant.findOne({ subdomain: 'new-co' }).lean();
    assert.equal(record.dbName, 'tenant_new_co');
    assert.equal(record.status, 'active');

    const User = getTenantModel(await dbManager.getConnection('tenant_new_co'), 'User');
    const admin = await User.findOne({ email: 'nina@newco.example.com' }).lean();
    assert.ok(admin.password !== 'SuperSecret1');
    assert.ok(await bcrypt.compare('SuperSecret1', admin.password));
    assert.equal(String(admin.tenantId), String(record._id));
  });

  test('the new admin is not visible from ABC', async () => {
    const AbcUser = getTenantModel(await dbManager.getConnection('tenant_abc'), 'User');
    assert.equal(await AbcUser.countDocuments({ email: 'nina@newco.example.com' }), 0);
  });

  test('the new tenant resolves with default branding', async () => {
    const res = await request(app).get('/api/tenants/branding').set('Host', 'new-co.localhost');
    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'New Co');
    assert.equal(res.body.branding.primaryColor, '#2563EB');
  });

  test('duplicate subdomain → 409', async () => {
    const res = await request(app).post('/api/tenants/register').send({ ...validBody, adminEmail: 'x@y.example.com' });
    assert.equal(res.status, 409);
  });

  test('invalid input → 400 with a message per field', async () => {
    const res = await request(app).post('/api/tenants/register').send({ subdomain: '-Bad!', adminEmail: 'nope', password: 'short' });
    assert.equal(res.status, 400);
    for (const field of ['companyName', 'subdomain', 'adminName', 'adminEmail', 'password']) {
      assert.ok(res.body.details[field], `expected an error for ${field}`);
    }
  });

  test('reserved subdomain → 400', async () => {
    const res = await request(app).post('/api/tenants/register').send({ ...validBody, subdomain: 'admin' });
    assert.equal(res.status, 400);
  });

  test('broken JSON body → 400, not 500', async () => {
    const res = await request(app).post('/api/tenants/register').set('Content-Type', 'application/json').send('{bad');
    assert.equal(res.status, 400);
  });
});
