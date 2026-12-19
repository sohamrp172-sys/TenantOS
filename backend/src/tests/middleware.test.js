/**
 * middleware.test.js  –  rateLimiter and requestLogger (no database needed)
 */

const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const createRateLimiter = require('../middleware/rateLimiter');
const createRequestLogger = require('../middleware/requestLogger');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('rateLimiter', () => {
  const buildApp = (options) => {
    const app = express();
    app.post('/limited', createRateLimiter(options), (req, res) => res.json({ ok: true }));
    return app;
  };

  test('allows requests up to the limit, then answers 429 with Retry-After', async () => {
    const app = buildApp({ windowMs: 60000, max: 2 });
    assert.equal((await request(app).post('/limited')).status, 200);
    const second = await request(app).post('/limited');
    assert.equal(second.status, 200);
    assert.equal(second.headers['x-ratelimit-remaining'], '0');

    const third = await request(app).post('/limited');
    assert.equal(third.status, 429);
    assert.equal(third.body.error, 'Too Many Requests');
    assert.ok(Number(third.headers['retry-after']) >= 1);
  });

  test('lets the client back in after the window passes', async () => {
    const app = buildApp({ windowMs: 100, max: 1 });
    assert.equal((await request(app).post('/limited')).status, 200);
    assert.equal((await request(app).post('/limited')).status, 429);
    await wait(150);
    assert.equal((await request(app).post('/limited')).status, 200);
  });

  test('each limiter keeps its own counters', async () => {
    const a = buildApp({ windowMs: 60000, max: 1 });
    const b = buildApp({ windowMs: 60000, max: 1 });
    assert.equal((await request(a).post('/limited')).status, 200);
    assert.equal((await request(b).post('/limited')).status, 200);
  });

  test('rejects invalid configuration', () => {
    assert.throws(() => createRateLimiter({ windowMs: 0, max: 5 }));
    assert.throws(() => createRateLimiter({ windowMs: 1000 }));
    assert.throws(() => createRateLimiter());
  });
});

describe('requestLogger', () => {
  test('logs time, tenant, method, path, status and duration', async () => {
    const lines = [];
    const app = express();
    app.use(createRequestLogger({ log: (line) => lines.push(line), enabled: true }));
    app.get('/api/thing', (req, res) => {
      req.tenant = { subdomain: 'abc' };
      res.status(201).json({});
    });

    await request(app).get('/api/thing');
    assert.equal(lines.length, 1);
    assert.match(lines[0], /^\d{4}-\d{2}-\d{2}T[\d:.]+Z abc GET \/api\/thing 201 \d+ms$/);
  });

  test('uses "-" when there is no tenant', async () => {
    const lines = [];
    const app = express();
    app.use(createRequestLogger({ log: (line) => lines.push(line), enabled: true }));
    app.get('/api/health', (req, res) => res.json({}));

    await request(app).get('/api/health');
    assert.match(lines[0], / - GET \/api\/health 200 /);
  });

  test('never logs the query string, so tokens in URLs stay out of logs', async () => {
    const lines = [];
    const app = express();
    app.use(createRequestLogger({ log: (line) => lines.push(line), enabled: true }));
    app.get('/x', (req, res) => res.json({}));

    await request(app).get('/x?token=SECRET123&password=hunter2');
    assert.ok(!lines[0].includes('SECRET123'));
    assert.ok(!lines[0].includes('hunter2'));
    assert.ok(lines[0].includes(' /x 200'));
  });

  test('is silent when disabled', async () => {
    const lines = [];
    const app = express();
    app.use(createRequestLogger({ log: (line) => lines.push(line), enabled: false }));
    app.get('/x', (req, res) => res.json({}));

    await request(app).get('/x');
    assert.equal(lines.length, 0);
  });
});
