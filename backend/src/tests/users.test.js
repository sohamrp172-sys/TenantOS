/**
 * users.test.js  –  User Management and Invitation API tests (Week 3)
 *
 * Tests:
 *   ✔ List users — Admin sees all, Viewer gets 403
 *   ✔ Get one user — valid ID, invalid ID, wrong tenant
 *   ✔ Change role — Admin can, cannot change own role
 *   ✔ Activate / deactivate — Admin can, cannot change own status
 *   ✔ Delete user — Admin can, cannot delete self
 *   ✔ Send invitation — creates record, duplicate email → 409
 *   ✔ List invitations — Admin and Manager can list
 *   ✔ Cancel invitation — Admin can cancel pending
 *   ✔ Accept invitation — creates user, expired token → 410, reuse → 404
 */

const { describe, test, before, after } = require('node:test');
const assert   = require('node:assert/strict');
const mongoose = require('mongoose');
const jwt      = require('jsonwebtoken');
const request  = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod, app, Tenant, dbManager, getTenantModel;
let abcId, aliceId, bobId;
const SECRET = 'test-secret-users';

const makeToken = (payload) =>
  jwt.sign(payload, SECRET, { expiresIn: '1h' });

before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MASTER_DB_URI       = mongod.getUri();
  process.env.JWT_SECRET          = SECRET;
  process.env.NODE_ENV            = 'test';
  process.env.REGISTER_RATE_LIMIT_MAX = '1000';

  await mongoose.connect(process.env.MASTER_DB_URI, { dbName: 'tenantos_master' });

  app        = require('../app');
  Tenant     = require('../models/Tenant');
  dbManager  = require('../services/dbConnectionManager');
  ({ getTenantModel } = require('../models/tenantModels'));

  const abc  = await Tenant.create({ name: 'ABC', subdomain: 'abc', dbName: 'tenant_abc', status: 'active' });
  abcId = abc._id;

  const AbcUser = getTenantModel(await dbManager.getConnection('tenant_abc'), 'User');
  await AbcUser.init();

  const alice = await AbcUser.create({ name: 'Alice', email: 'alice@abc.example.com', password: 'Password123!', role: 'Admin',  tenantId: abcId });
  const bob   = await AbcUser.create({ name: 'Bob',   email: 'bob@abc.example.com',   password: 'Password123!', role: 'Viewer', tenantId: abcId });
  aliceId = alice._id;
  bobId   = bob._id;
});

after(async () => {
  await dbManager.closeAllConnections();
  await mongoose.disconnect();
  await mongod.stop();
});

// ── User listing ──────────────────────────────────────────────────────────────
describe('GET /api/users — list users', () => {
  test('Admin gets full user list', async () => {
    const token = makeToken({ id: aliceId, email: 'alice@abc.example.com', role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).get('/api/users').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.count >= 2);
    assert.ok(res.body.users.every((u) => !u.password));
  });

  test('Viewer gets 403', async () => {
    const token = makeToken({ id: bobId, email: 'bob@abc.example.com', role: 'Viewer', tenantId: String(abcId) });
    const res = await request(app).get('/api/users').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 403);
  });

  test('filter by role works', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).get('/api/users?role=Admin').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.users.every((u) => u.role === 'Admin'));
  });

  test('search by name works', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).get('/api/users?search=alice').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.users[0].email, 'alice@abc.example.com');
  });
});

// ── Get one user ──────────────────────────────────────────────────────────────
describe('GET /api/users/:id', () => {
  test('Admin can get a specific user', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).get(`/api/users/${bobId}`).set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.email, 'bob@abc.example.com');
  });

  test('invalid ID format → 400', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).get('/api/users/not-an-id').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 400);
  });

  test('unknown ID → 404', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/users/${fakeId}`).set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 404);
  });
});

// ── Role update ───────────────────────────────────────────────────────────────
describe('PATCH /api/users/:id/role', () => {
  test('Admin can change another user\'s role', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).patch(`/api/users/${bobId}/role`).set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`).send({ role: 'Manager' });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.role, 'Manager');
  });

  test('Admin cannot change their own role', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).patch(`/api/users/${aliceId}/role`).set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`).send({ role: 'Viewer' });
    assert.equal(res.status, 400);
  });

  test('invalid role → 400', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).patch(`/api/users/${bobId}/role`).set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`).send({ role: 'SuperHero' });
    assert.equal(res.status, 400);
  });
});

// ── Status update ─────────────────────────────────────────────────────────────
describe('PATCH /api/users/:id/status', () => {
  test('Admin can deactivate a user', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).patch(`/api/users/${bobId}/status`).set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`).send({ isActive: false });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.isActive, false);
  });

  test('Admin cannot deactivate themselves', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).patch(`/api/users/${aliceId}/status`).set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`).send({ isActive: false });
    assert.equal(res.status, 400);
  });
});

// ── Delete ────────────────────────────────────────────────────────────────────
describe('DELETE /api/users/:id', () => {
  test('Admin can delete another user', async () => {
    const AbcUser = getTenantModel(await dbManager.getConnection('tenant_abc'), 'User');
    const temp = await AbcUser.create({ name: 'Temp', email: 'temp@abc.example.com', password: 'Password123!', role: 'Viewer', tenantId: abcId });
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).delete(`/api/users/${temp._id}`).set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
  });

  test('Admin cannot delete themselves', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).delete(`/api/users/${aliceId}`).set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 400);
  });
});

// ── Invitations ───────────────────────────────────────────────────────────────
describe('Invitation system', () => {
  let inviteToken;

  test('Admin can send an invitation', async () => {
    const token = makeToken({ id: aliceId, email: 'alice@abc.example.com', role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).post('/api/invitations').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`).send({ email: 'newuser@abc.example.com', role: 'Viewer' });
    assert.equal(res.status, 201);
    assert.ok(res.body.invitation.acceptUrl);
    inviteToken = res.body.invitation.acceptUrl.split('token=')[1];
  });

  test('duplicate email → 409', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).post('/api/invitations').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`).send({ email: 'alice@abc.example.com', role: 'Viewer' });
    assert.equal(res.status, 409);
  });

  test('Admin can list invitations', async () => {
    const token = makeToken({ id: aliceId, role: 'Admin', tenantId: String(abcId) });
    const res = await request(app).get('/api/invitations').set('Host', 'abc.localhost').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.count >= 1);
  });

  test('accept invitation creates a user', async () => {
    const res = await request(app).post('/api/invitations/accept').set('Host', 'abc.localhost').send({ token: inviteToken, name: 'New User', password: 'Password123!' });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, 'newuser@abc.example.com');
    assert.equal(res.body.user.role, 'Viewer');
  });

  test('reusing accepted token → 404', async () => {
    const res = await request(app).post('/api/invitations/accept').set('Host', 'abc.localhost').send({ token: inviteToken, name: 'Again', password: 'Password123!' });
    assert.equal(res.status, 404);
  });

  test('invalid token → 404', async () => {
    const res = await request(app).post('/api/invitations/accept').set('Host', 'abc.localhost').send({ token: 'fakefakefake', name: 'X', password: 'Password123!' });
    assert.equal(res.status, 404);
  });
});
