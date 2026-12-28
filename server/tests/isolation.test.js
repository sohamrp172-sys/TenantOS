const { MongoMemoryServer } = require('mongodb-memory-server');
let server, master, getTenantDb, a, b;

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  process.env.MONGO_URI = server.getUri();
  master = require('../src/db/master');
    await master.asPromise();
  ({ getTenantDb } = require('../src/db/tenantConnection'));
  a = getTenantDb({ dbName: 'tenant_a' });
  b = getTenantDb({ dbName: 'tenant_b' });
}, 600000);

afterAll(async () => {
  await master?.close();
  await server?.stop();
});

test('Company B cannot read Company A data', async () => {
  const user = await a.model('User').create({ email: 'x@test.com' });
  expect(await b.model('User').findById(user._id)).toBeNull();
  expect(await b.model('User').countDocuments()).toBe(0);
});

test('data stays separate when both write at once', async () => {
  await Promise.all([
    a.model('Role').create({ name: 'OnlyA' }),
    b.model('Role').create({ name: 'OnlyB' }),
  ]);
  expect(await a.model('Role').exists({ name: 'OnlyB' })).toBeNull();
  expect(await b.model('Role').exists({ name: 'OnlyA' })).toBeNull();
});

test('a request without a company is rejected', () => {
  expect(() => getTenantDb(undefined)).toThrow('Tenant context missing');
});