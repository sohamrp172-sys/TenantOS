/**
 * app.js
 *
 * Creates and configures the Express application.
 * Does NOT start the server – that happens in server.js.
 * Keeping them separate makes testing easier (we can import the app
 * without actually binding to a port).
 *
 * Middleware order matters in Express:
 *   1. CORS            – must be first so preflight OPTIONS requests work
 *   2. JSON parser     – parses request bodies
 *   3. tenantResolver  – attaches req.tenant and req.tenantDb to every request
 *   4. Routes          – actual API endpoints
 *   5. 404 handler     – catches any unmatched route
 *   6. Error handler   – catches any error thrown in a route
 */

const express = require('express');
const cors = require('cors');
const tenantResolver = require('./middleware/tenantResolver');
const tenantRoutes = require('./routes/tenantRoutes');

const app = express();

// ── 1. CORS ───────────────────────────────────────────────────────────────────
// Allow requests from the React dev server and any tenant subdomain.
app.use(
  cors({
    // In production, replace this with a strict origin whitelist.
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. curl, Postman, server-to-server)
      if (!origin) return callback(null, true);
      // Allow any localhost origin during development
      if (origin.includes('localhost')) return callback(null, true);
      // Allow any *.tenantos.com origin in production
      if (origin.endsWith('.tenantos.com')) return callback(null, true);
      callback(new Error(`CORS: origin "${origin}" not allowed`));
    },
    credentials: true, // needed when we add JWT cookies later
  })
);

// ── 2. Body parsers ───────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── 3. Tenant resolver middleware ─────────────────────────────────────────────
// Every request goes through this. It reads the subdomain from the hostname,
// verifies the tenant, and attaches req.tenant + req.tenantDb.
app.use(tenantResolver);

// ── 4. Routes ─────────────────────────────────────────────────────────────────
app.use('/api/tenant', tenantRoutes);

// Health check – useful for load balancers and uptime monitors
// Note: this is AFTER tenantResolver, so it also verifies the tenant.
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    tenant: req.tenant?.name || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

// ── 5. 404 handler ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} does not exist`,
  });
});

// ── 6. Global error handler ───────────────────────────────────────────────────
// Express calls this when any route calls next(error) or throws.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);

  // Never expose stack traces or internal details to the client
  res.status(err.status || 500).json({
    error: 'Server Error',
    message:
      process.env.NODE_ENV === 'development'
        ? err.message
        : 'An unexpected error occurred',
  });
});

module.exports = app;
