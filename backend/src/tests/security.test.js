/**
 * security.test.js  –  Cross-tenant and RBAC security tests
 *
 * These are the exact checks required for the mid-project review:
 *
 *   ✔ ABC user's token is BLOCKED on XYZ's API (403)
 *   ✔ XYZ user's token is BLOCKED on ABC's API (403)
 *   ✔ Valid token on the correct tenant → 200
 *   ✔ No token → 401
 *   ✔ Expired token → 401
 *   ✔ Tampered token → 401
 *   ✔ Viewer cannot call an Admin-only route → 403
 *   ✔ Admin can call an Admin-only route → 200
 *
 * Run:  npm test
 * To demo cross-tenant blocking live in Postman, see docs/postman/TenantOS.postman_collection.json
 */

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const express = require('express');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;
let app;
let Tenant;
let dbManager;
let getTenantModel;
let tenantResolver;
let authMiddleware;
let requireRole;
let abcId, xyzId;

const SECRET = 'test-secret-do-not-use-in-production';

// Build a small test token the same way Shobhit's login API does.
const makeToken = (payload, options = {}) =>
  jwt.sign(payload, SECRET, { expiresIn: '1h', ...options });

before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MASTER_DB_URI = mongod.getUri();
  process.env.JWT_SECRET = SECRET;
  process.env.NODE_ENV = 'test';
  process.env.REGISTER_RATE_LIMIT_MAX = '1000';

  await mongoose.connect(process.env.MASTER_DB_URI, { dbName: 'tenantos_master' });

  app = require('../app');
  Tenant = require('../models/Tenant');
  dbManager = require('../services/dbConnectionManager');
  ({ getTenantModel } = require('../models/tenantModels'));
  tenantResolver = require('../middleware/tenantResolver');
  authMiddleware = require('../middleware/authMiddleware');
  requireRole = require('../middleware/roleMiddleware');

  const abc = await Tenant.create({ name: 'ABC Technologies', subdomain: 'abc', dbName: 'tenant_abc', status: 'active' });
  const xyz = await Tenant.create({ name: 'XYZ Solutions',    subdomain: 'xyz', dbName: 'tenant_xyz', status: 'active' });
  abcId = abc._id;
  xyzId = xyz._id;

  // Seed one user each so the DB exists and is non-empty.
  const AbcUser = getTenantModel(await dbManager.getConnection('tenant_abc'), 'User');
  const XyzUser = getTenantModel(await dbManager.getConnection('tenant_xyz'), 'User');
  await AbcUser.create({ name: 'Alice', email: 'alice@abc.example.com', password: 'Password123!', role: 'Admin',  tenantId: abcId });
  await XyzUser.create({ name: 'Carol', email: 'carol@xyz.example.com', password: 'Password123!', role: 'Viewer', tenantId: xyzId });
});

after(async () => {
  await dbManager.closeAllConnections();
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Cross-tenant security lock (mid-project review requirement)', () => {
  test('ABC token on ABC host → 200 (correct tenant, should work)', async () => {
    const token = makeToken({ id: 'u1', email: 'alice@abc.example.com', role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).get('/api/me').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.email, 'alice@abc.example.com');
  });

  test('ABC token on XYZ host → 403 (CROSS-TENANT BLOCKED)', async () => {
    const abcToken = makeToken({ id: 'u1', email: 'alice@abc.example.com', role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).get('/api/me').set('Host', 'xyz.localhost').set('Authorization', `Bearer ${abcToken}`);
    assert.equal(res.status, 403);
    assert.equal(res.body.error, 'Forbidden');
    assert.match(res.body.message, /Cross-tenant/i);
  });

  test('XYZ token on ABC host → 403 (CROSS-TENANT BLOCKED)', async () => {
    const xyzToken = makeToken({ id: 'u2', email: 'carol@xyz.example.com', role: 'Viewer', tenantId: String(xyzId) });
    const res = await request(app).get('/api/me').set('Host', 'abc.localhost').set('Authorization', `Bearer ${xyzToken}`);
    assert.equal(res.status, 403);
    assert.equal(res.body.error, 'Forbidden');
  });

  test('XYZ token on XYZ host → 200 (correct tenant, should work)', async () => {
    const token = makeToken({ id: 'u2', email: 'carol@xyz.example.com', role: 'Viewer', tenantId: String(xyzId) });
    const res = await request(app).get('/api/me').set('Host', 'xyz.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.email, 'carol@xyz.example.com');
  });
});

describe('Invalid token cases', () => {
  test('No token → 401', async () => {
    const res = await request(app).get('/api/me').set('Host', 'abc.localhost');
    assert.equal(res.status, 401);
    assert.equal(res.body.error, 'Unauthorized');
  });

  test('Malformed Authorization header → 401', async () => {
    const res = await request(app).get('/api/me').set('Host', 'abc.localhost').set('Authorization', 'NotBearer abc');
    assert.equal(res.status, 401);
  });

  test('Expired token → 401', async () => {
    const expired = makeToken({ id: 'u1', tenantId: String(abcId) }, { expiresIn: '-1s' });
    const res = await request(app).get('/api/me').set('Host', 'abc.localhost').set('Authorization', `Bearer ${expired}`);
    assert.equal(res.status, 401);
    assert.match(res.body.message, /expired/i);
  });

  test('Token signed with wrong secret → 401', async () => {
    const tampered = jwt.sign({ id: 'u1', tenantId: String(abcId) }, 'wrong-secret');
    const res = await request(app).get('/api/me').set('Host', 'abc.localhost').set('Authorization', `Bearer ${tampered}`);
    assert.equal(res.status, 401);
  });

  test('Token with payload edited after signing → 401', async () => {
    // Take a valid token, decode the payload, change the tenantId, re-encode
    // without re-signing. JWT verification must catch this.
    const valid = makeToken({ id: 'u1', tenantId: String(abcId) });
    const [header, , sig] = valid.split('.');
    const fakePayload = Buffer.from(JSON.stringify({ id: 'u1', tenantId: String(xyzId) })).toString('base64url');
    const tampered = `${header}.${fakePayload}.${sig}`;
    const res = await request(app).get('/api/me').set('Host', 'abc.localhost').set('Authorization', `Bearer ${tampered}`);
    assert.equal(res.status, 401);
  });
});

describe('Role-based access control (RBAC)', () => {
  // Build a small app with one Admin-only route.
  let rbacApp;
  before(() => {
    rbacApp = express();
    rbacApp.get('/admin-only', tenantResolver, authMiddleware, requireRole('Admin'), (req, res) => res.json({ ok: true }));
  });

  test('Admin calling Admin-only route → 200', async () => {
    const token = makeToken({ id: 'u1', email: 'alice@abc.example.com', role: 'Admin', tenantId: String(abcId) });
    const res = await request(rbacApp).get('/admin-only').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
  });

  test('Viewer calling Admin-only route → 403', async () => {
    const token = makeToken({ id: 'u3', email: 'bob@abc.example.com', role: 'Viewer', tenantId: String(abcId) });
    const res = await request(rbacApp).get('/admin-only').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 403);
    assert.equal(res.body.error, 'Forbidden');
    assert.match(res.body.message, /Admin/);
  });

  test('Manager calling Admin-only route → 403', async () => {
    const token = makeToken({ id: 'u4', email: 'mark@abc.example.com', role: 'Manager', tenantId: String(abcId) });
    const res = await request(rbacApp).get('/admin-only').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 403);
  });

  test('Multi-role: Manager on Admin+Manager route → 200', async () => {
    const mgr = express();
    mgr.get('/route', tenantResolver, authMiddleware, requireRole('Admin', 'Manager'), (req, res) => res.json({ ok: true }));
    const token = makeToken({ id: 'u4', email: 'mark@abc.example.com', role: 'Manager', tenantId: String(abcId) });
    const res = await request(mgr).get('/route').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
  });
});
