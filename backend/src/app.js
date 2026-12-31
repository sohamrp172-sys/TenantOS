/**
 * app.js  –  Express app setup (server.js starts it)
 *
 * Route map:
 *   GET  /api/health            public, no tenant
 *   POST /api/tenants/register  public, no tenant (company sign-up)
 *   GET  /api/tenants/branding  tenant-resolved
 *   GET  /api/tenant/info       tenant-resolved (alias used by the current frontend)
 *   /api/*                      everything else is tenant-resolved first
 *
 * Order for protected routes added later (Week 3):
 *   tenantResolver → authMiddleware → permission check → controller
 */

const express = require('express');
const cors = require('cors');
const tenantResolver = require('./middleware/tenantResolver');
const authMiddleware = require('./middleware/authMiddleware');
const createRequestLogger = require('./middleware/requestLogger');
const tenantRoutes = require('./routes/tenantRoutes');
const { getTenantBranding } = require('./controllers/tenantController');

const authRoutes       = require('./routes/authRoutes');
const userRoutes       = require('./routes/userRoutes');
const invitationRoutes = require('./routes/invitationRoutes');

const app = express();

// One log line per request (method, path, status, time, tenant). No bodies or headers.
app.use(createRequestLogger());

app.use(
  cors({
    // Development: any localhost origin. Production: *.tenantos.com only.
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // curl, Postman, server-to-server
      let hostname;
      try {
        hostname = new URL(origin).hostname;
      } catch {
        return callback(null, false);
      }
      const isLocal = hostname === 'localhost' || hostname.endsWith('.localhost');
      const isTenantDomain = hostname === 'tenantos.com' || hostname.endsWith('.tenantos.com');
      return callback(null, isLocal || isTenantDomain);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '100kb' }));

// ── Public routes (no tenant context) ────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.use('/api/tenants',     tenantRoutes);
app.use('/api/auth',       authRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/invitations', invitationRoutes);

// ── Tenant-scoped routes ─────────────────────────────────────────────────────
app.get('/api/tenant/info', tenantResolver, getTenantBranding);

// Protected test route — used by the cross-tenant security tests and the
// mid-project demo. Returns the current user's profile from their tenant DB.
app.get('/api/me', tenantResolver, authMiddleware, (req, res) => {
  res.json({ id: req.user.id, email: req.user.email, role: req.user.role, tenantId: req.user.tenantId });
});

// Any other /api route must belong to a valid tenant before anything else runs.
app.use('/api', tenantResolver);

// ── 404 ──────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', message: `Route ${req.method} ${req.path} does not exist` });
});

// ── Error handler (never leaks stack traces or secrets) ──────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Bad Request', message: 'Request body must be valid JSON.' });
  }
  console.error('Unhandled error:', err.message);
  return res.status(err.status || 500).json({
    error: 'Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'An unexpected error occurred',
  });
});

module.exports = app;
