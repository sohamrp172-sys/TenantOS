const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { getConnection, closeAllConnections } = require('../services/dbConnectionManager');
const { getTenantModel } = require('../models/tenantModels');

let server;

before(async () => {
  server = await MongoMemoryServer.create(); // temporary database, not Atlas
  process.env.MASTER_DB_URI = server.getUri();
});

after(async () => {
  await closeAllConnections();
  await server?.stop();
});

test('tenant B cannot read tenant A data', async () => {
  const UserA = getTenantModel(await getConnection('tenant_a'), 'User');
  const UserB = getTenantModel(await getConnection('tenant_b'), 'User');
  const { insertedId } = await UserA.collection.insertOne({ email: 'x@test.com' });

  assert.strictEqual(await UserA.countDocuments(), 1);
  assert.strictEqual(await UserB.findById(insertedId), null);
  assert.strictEqual(await UserB.countDocuments(), 0);
});

test('an invalid database name is rejected', async () => {
  await assert.rejects(getConnection('admin'), /Invalid tenant database name/);
});