/**
 * runTests.js
 *
 * A lightweight test runner that doesn't rely on Jest workers.
 * Uses Node's built-in assert module.
 * Run with:  node src/tests/runTests.js
 *
 * This runs the same logic as the Jest tests but through plain Node
 * so they work on any machine regardless of Jest worker issues.
 */

const assert = require('assert');
const http   = require('http');

// ── Colour helpers ────────────────────────────────────────────────────────────
const green  = (s) => `\x1b[32m${s}\x1b[0m`;
const red    = (s) => `\x1b[31m${s}\x1b[0m`;
const bold   = (s) => `\x1b[1m${s}\x1b[0m`;

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    const result = fn();
    if (result && typeof result.then === 'function') {
      result
        .then(() => { console.log(green('  ✓'), name); passed++; })
        .catch((err) => { console.log(red('  ✗'), name, red(`→ ${err.message}`)); failed++; });
    } else {
      console.log(green('  ✓'), name);
      passed++;
    }
  } catch (err) {
    console.log(red('  ✗'), name, red(`→ ${err.message}`));
    failed++;
  }
}

// ── 1. extractSubdomain utility tests (pure, no server needed) ───────────────
console.log(bold('\nextractSubdomain utility'));
const ex = require('../utils/extractSubdomain');

test('"abc.localhost" → "abc"',      () => assert.strictEqual(ex('abc.localhost'), 'abc'));
test('"xyz.localhost" → "xyz"',      () => assert.strictEqual(ex('xyz.localhost'), 'xyz'));
test('"abc.localhost:5000" → "abc"', () => assert.strictEqual(ex('abc.localhost:5000'), 'abc'));
test('"abc.tenantos.com" → "abc"',   () => assert.strictEqual(ex('abc.tenantos.com'), 'abc'));
test('"localhost" → null',           () => assert.strictEqual(ex('localhost'), null));
test('"localhost:5000" → null',      () => assert.strictEqual(ex('localhost:5000'), null));
test('empty string → null',          () => assert.strictEqual(ex(''), null));
test('"www.tenantos.com" → null',    () => assert.strictEqual(ex('www.tenantos.com'), null));

// ── 2. HTTP integration tests (requires backend running on localhost:5000) ────
// These tests send real HTTP requests to the Express server.
// Run the backend first:  npm run dev  (in a separate terminal)
//
// If the server is not running, these tests are skipped gracefully.

const API = 'http://localhost:5000';

function httpGet(path, host) {
  return new Promise((resolve) => {
    const req = http.get(
      `${API}${path}`,
      { headers: { Host: host } },
      (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => {
          try { resolve({ status: res.statusCode, body: JSON.parse(body) }); }
          catch { resolve({ status: res.statusCode, body: {} }); }
        });
      }
    );
    req.setTimeout(3000, () => { req.destroy(); resolve(null); });
    req.on('error', () => resolve(null));
  });
}

async function runHttpTests() {
  // Check if server is up
  const ping = await httpGet('/api/health', 'abc.localhost');
  if (!ping) {
    console.log(bold('\nHTTP integration tests'));
    console.log('  ⚠  Backend not running – skipping HTTP tests');
    console.log('     Start the backend with: cd backend && npm run dev\n');
    return;
  }

  console.log(bold('\nHTTP integration tests (live server)'));

  const checks = [
    // [description, path, host, assertFn]
    ['abc.localhost /info → 200 + ABC Technologies',
      '/api/tenant/info', 'abc.localhost',
      (r) => { assert.strictEqual(r.status, 200); assert.strictEqual(r.body.name, 'ABC Technologies'); }],

    ['xyz.localhost /info → 200 + XYZ Solutions',
      '/api/tenant/info', 'xyz.localhost',
      (r) => { assert.strictEqual(r.status, 200); assert.strictEqual(r.body.name, 'XYZ Solutions'); }],

    ['ABC primaryColor is #2563EB',
      '/api/tenant/info', 'abc.localhost',
      (r) => assert.strictEqual(r.body.branding.primaryColor, '#2563EB')],

    ['XYZ primaryColor is #16A34A',
      '/api/tenant/info', 'xyz.localhost',
      (r) => assert.strictEqual(r.body.branding.primaryColor, '#16A34A')],

    ['Unknown subdomain → 404',
      '/api/tenant/info', 'ghost.localhost',
      (r) => assert.strictEqual(r.status, 404)],

    ['Inactive tenant (infotact) → 403',
      '/api/tenant/info', 'infotact.localhost',
      (r) => assert.strictEqual(r.status, 403)],

    ['Plain localhost (no subdomain) → 400',
      '/api/tenant/info', 'localhost',
      (r) => assert.strictEqual(r.status, 400)],

    ['Response excludes dbName',
      '/api/tenant/info', 'abc.localhost',
      (r) => assert.ok(!('dbName' in r.body))],

    ['Response excludes _id',
      '/api/tenant/info', 'abc.localhost',
      (r) => assert.ok(!('_id' in r.body))],
  ];

  for (const [desc, path, host, assertFn] of checks) {
    const res = await httpGet(path, host);
    test(desc, () => { if (!res) throw new Error('no response'); assertFn(res); });
  }
}

runHttpTests().then(() => {
  setTimeout(() => {
    console.log('\n' + bold('─'.repeat(40)));
    console.log(green(`  Passed: ${passed}`), ' ', failed ? red(`Failed: ${failed}`) : '');
    console.log(bold('─'.repeat(40)) + '\n');
    process.exit(failed > 0 ? 1 : 0);
  }, 100);
});
