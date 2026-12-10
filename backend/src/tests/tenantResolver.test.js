/**
 * tenantResolver.test.js
 * Week 1 acceptance tests – no real DB needed (all mocked).
 */

// jest.mock calls are hoisted by Jest, so these run before any require()
jest.mock('../config/masterDb', () => jest.fn().mockResolvedValue(undefined));
jest.mock('../models/Tenant');
jest.mock('../services/dbConnectionManager', () => ({
  getConnection: jest.fn().mockResolvedValue({ readyState: 1, model: jest.fn(), models: {} }),
  closeAllConnections: jest.fn().mockResolvedValue(undefined),
  getActiveConnectionCount: jest.fn().mockReturnValue(0),
}));

const request = require('supertest');
const app     = require('../app');
const Tenant  = require('../models/Tenant');

// ── Fixtures ──────────────────────────────────────────────────────────────────
const fixtures = {
  abc: {
    name: 'ABC Technologies', subdomain: 'abc', dbName: 'tenant_abc', status: 'active',
    branding: { logoUrl: 'http://example.com/abc.png', primaryColor: '#2563EB', companyTagline: 'Engineering the Future' },
  },
  xyz: {
    name: 'XYZ Solutions', subdomain: 'xyz', dbName: 'tenant_xyz', status: 'active',
    branding: { logoUrl: 'http://example.com/xyz.png', primaryColor: '#16A34A', companyTagline: 'Solving Tomorrow' },
  },
  infotact: {
    name: 'Infotact Solutions', subdomain: 'infotact', dbName: 'tenant_infotact', status: 'inactive',
    branding: { logoUrl: '', primaryColor: '#6B7280', companyTagline: '' },
  },
};

const mockLookup = (key) => {
  Tenant.findOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(fixtures[key] ?? null) });
};

// ── Suite 1: Valid tenants ─────────────────────────────────────────────────────
describe('Valid active tenants', () => {
  test('abc.localhost → ABC Technologies (200)', async () => {
    mockLookup('abc');
    const res = await request(app).get('/api/tenant/info').set('Host', 'abc.localhost');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('ABC Technologies');
    expect(res.body.subdomain).toBe('abc');
  });

  test('xyz.localhost → XYZ Solutions (200)', async () => {
    mockLookup('xyz');
    const res = await request(app).get('/api/tenant/info').set('Host', 'xyz.localhost');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('XYZ Solutions');
    expect(res.body.subdomain).toBe('xyz');
  });

  test('ABC branding primaryColor is #2563EB', async () => {
    mockLookup('abc');
    const res = await request(app).get('/api/tenant/info').set('Host', 'abc.localhost');
    expect(res.body.branding.primaryColor).toBe('#2563EB');
  });

  test('XYZ branding primaryColor is #16A34A', async () => {
    mockLookup('xyz');
    const res = await request(app).get('/api/tenant/info').set('Host', 'xyz.localhost');
    expect(res.body.branding.primaryColor).toBe('#16A34A');
  });

  test('Health check includes tenant name', async () => {
    mockLookup('abc');
    const res = await request(app).get('/api/health').set('Host', 'abc.localhost');
    expect(res.status).toBe(200);
    expect(res.body.tenant).toBe('ABC Technologies');
  });
});

// ── Suite 2: Error cases ───────────────────────────────────────────────────────
describe('Error cases', () => {
  test('Unknown subdomain → 404', async () => {
    mockLookup('ghost');
    const res = await request(app).get('/api/tenant/info').set('Host', 'ghost.localhost');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Tenant Not Found');
  });

  test('Inactive tenant → 403', async () => {
    mockLookup('infotact');
    const res = await request(app).get('/api/tenant/info').set('Host', 'infotact.localhost');
    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Tenant Inactive');
  });

  test('Plain localhost (no subdomain) → 400', async () => {
    const res = await request(app).get('/api/tenant/info').set('Host', 'localhost');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Bad Request');
  });
});

// ── Suite 3: Security ──────────────────────────────────────────────────────────
describe('Security – no internal fields in response', () => {
  test('Response excludes dbName', async () => {
    mockLookup('abc');
    const res = await request(app).get('/api/tenant/info').set('Host', 'abc.localhost');
    expect(res.body).not.toHaveProperty('dbName');
  });

  test('Response excludes _id', async () => {
    mockLookup('abc');
    const res = await request(app).get('/api/tenant/info').set('Host', 'abc.localhost');
    expect(res.body).not.toHaveProperty('_id');
  });

  test('ABC and XYZ return different primaryColor values', async () => {
    mockLookup('abc');
    const r1 = await request(app).get('/api/tenant/info').set('Host', 'abc.localhost');
    mockLookup('xyz');
    const r2 = await request(app).get('/api/tenant/info').set('Host', 'xyz.localhost');
    expect(r1.body.branding.primaryColor).not.toBe(r2.body.branding.primaryColor);
  });
});

// ── Suite 4: extractSubdomain utility (pure function, zero mocks needed) ──────
describe('extractSubdomain utility', () => {
  const ex = require('../utils/extractSubdomain');

  test('"abc.localhost" → "abc"',          () => expect(ex('abc.localhost')).toBe('abc'));
  test('"xyz.localhost" → "xyz"',          () => expect(ex('xyz.localhost')).toBe('xyz'));
  test('"abc.localhost:5000" → "abc"',     () => expect(ex('abc.localhost:5000')).toBe('abc'));
  test('"abc.tenantos.com" → "abc"',       () => expect(ex('abc.tenantos.com')).toBe('abc'));
  test('"localhost" → null',               () => expect(ex('localhost')).toBeNull());
  test('"localhost:5000" → null',          () => expect(ex('localhost:5000')).toBeNull());
  test('empty string → null',              () => expect(ex('')).toBeNull());
  test('"www.tenantos.com" → null',        () => expect(ex('www.tenantos.com')).toBeNull());
});
