# TenantOS – Multi-Tenant B2B SaaS Platform

TenantOS is one web application that many companies (tenants) use at the same time.
Each company has its own subdomain, users, branding and **its own MongoDB database**,
so one company can never read another company's data.

`abc.tenantos.com` → ABC Technologies (blue branding, isolated database)  
`xyz.tenantos.com` → XYZ Solutions (green branding, isolated database)  
Same code. Completely separate data.

---

## CI Status

[![Backend Tests](https://github.com/sohamrp172-sys/TenantOS/actions/workflows/ci.yml/badge.svg)](https://github.com/sohamrp172-sys/TenantOS/actions/workflows/ci.yml)

---

## What It Looks Like

### Two companies, one codebase — completely separate data

```
http://abc.localhost:5173          http://xyz.localhost:5173
┌─────────────────────────┐        ┌─────────────────────────┐
│  🔵 ABC Technologies    │        │  🟢 XYZ Solutions        │
│  ─────────────────────  │        │  ─────────────────────  │
│  Email                  │        │  Email                  │
│  [alice@abc.example.com]│        │  [carol@xyz.example.com]│
│                         │        │                         │
│  Password               │        │  Password               │
│  [•••••••••••]          │        │  [•••••••••••]          │
│                         │        │                         │
│  [ Log In → ]           │        │  [ Log In → ]           │
└─────────────────────────┘        └─────────────────────────┘
     Primary: #2563EB (blue)             Primary: #16A34A (green)
     Database: tenant_abc                Database: tenant_xyz
```

### Dashboard after login

```
┌──────────────────────────────────────────────┐
│  🔵 ABC Technologies         [Log out]        │
│  ────────────────────────────────────────── │
│  Welcome back, Alice                         │
│  Role: Admin                                 │
│  Email: alice@abc.example.com                │
│  Company: ABC Technologies                   │
└──────────────────────────────────────────────┘
```

### Cross-tenant token block (security demo)

```
Request:
  GET /api/me
  Host: xyz.localhost:5000
  Authorization: Bearer <token issued for abc.localhost>

Response: 403 Forbidden
{
  "error": "Forbidden",
  "message": "Cross-tenant access denied."
}
```

### Test suite output

```
▶ extractSubdomain         ✔ 9 tests
▶ rateLimiter              ✔ 4 tests
▶ requestLogger            ✔ 4 tests
▶ Day 2 – health check     ✔ 1 test
▶ Days 3–4 – tenant resolution & branding  ✔ 10 tests
▶ Days 8 & 10 – req.tenantDb isolation     ✔ 5 tests
▶ Day 5 – POST /api/tenants/register       ✔ 7 tests
▶ Cross-tenant security lock               ✔ 4 tests
▶ Invalid token cases                      ✔ 5 tests
▶ Role-based access control                ✔ 4 tests

ℹ tests 53  pass 53  fail 0
```

---

## Project Structure

```
TenantOS/
├── .github/
│   └── workflows/
│       └── ci.yml              GitHub Actions — runs backend tests on every push
├── backend/
│   └── src/
│       ├── config/             masterDb.js — connects to tenantos_master
│       ├── controllers/        tenantController.js, authController.js
│       ├── middleware/         tenantResolver.js, authMiddleware.js,
│       │                       roleMiddleware.js, rateLimiter.js, requestLogger.js
│       ├── models/             Tenant.js (master DB), tenantModels.js,
│       │                       tenant/userSchema.js
│       ├── routes/             tenantRoutes.js, authRoutes.js
│       ├── seed/               seedTenants.js — demo companies and users
│       ├── services/           dbConnectionManager.js, tenantProvisioning.js
│       ├── tests/              automated tests (node:test + mongodb-memory-server)
│       ├── app.js              Express app
│       └── server.js           starts the server
├── frontend/
│   └── src/
│       ├── components/         Navbar, Sidebar, ProtectedRoute
│       ├── context/            TenantContext.jsx, AuthContext.jsx
│       ├── hooks/              useTenant.js, useAuth.js
│       ├── pages/              LoginPage, DashboardPage, UserManagement,
│       │                       RolesPermissions, BrandingSettings,
│       │                       Invitations, UsageBilling
│       ├── services/           api.js (Axios instance), authService.js,
│       │                       tenantService.js
│       └── App.jsx
├── docs/
│   ├── postman/                TenantOS.postman_collection.json
│   └── screenshots/            drop PNGs here (see docs/screenshots/README.md)
└── README.md
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js 22, Express.js |
| Database | MongoDB, Mongoose, one database per tenant |
| Auth | JWT (`jsonwebtoken`), bcrypt (`bcryptjs`) |
| Frontend | React 18, Vite, React Router v6, Context API, Axios |
| Testing | `node:test` (built-in), `mongodb-memory-server`, `supertest` |
| CI | GitHub Actions |
| Billing | Stripe test mode (Week 4) |

---

## How a Request Is Handled

```
Browser → abc.localhost:5173
  ↓
Vite dev proxy → localhost:5000  (preserves the abc.localhost hostname)
  ↓
tenantResolver middleware
  reads "abc" from the Host header
  looks up "abc" in tenantos_master
  unknown → 404 | inactive → 403 | no subdomain → 400
  opens (or reuses) the connection to tenant_abc
  sets req.tenant and req.tenantDb
  ↓
authMiddleware  (protected routes only)
  verifies JWT signature and expiry
  compares token's tenantId with req.tenant._id
  mismatch → 403 Forbidden  (cross-tenant block)
  ↓
roleMiddleware  (role-restricted routes only)
  checks req.user.role against the allowed list
  wrong role → 403 Forbidden
  ↓
controller
  reads/writes only inside tenant_abc
```

**Rules the code enforces:**

- Tenant identity comes from the hostname, never from the request body.
- Database names come from the master DB record — `getConnection()` rejects anything not shaped like `tenant_xxx`.
- Controllers get tenant models with `getTenantModel(req.tenantDb, 'User')`, so a query can only run on the current tenant's database.
- A valid JWT from Company A is blocked on Company B's subdomain with 403.
- Responses never include `dbName`, password hashes or internal `_id` fields.
- Request bodies, headers and query strings are never written to logs.

---

## Setup

### Prerequisites

| Tool | Where to get it |
|------|----------------|
| Node.js 20 or newer (LTS) | https://nodejs.org |
| Git | https://git-scm.com |
| MongoDB Community Server | https://www.mongodb.com/try/download/community |
| Postman (optional, to test APIs) | https://www.postman.com/downloads |

**MongoDB on Windows:** use the `.msi` installer → Complete → keep *Install MongoD as a Service* ticked.  
Verify it is running: `netstat -an | findstr 27017` should show `LISTENING`.  
No local MongoDB? Use a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster and paste its URI into `MASTER_DB_URI`.

### 1. Clone the repo

```bash
git clone https://github.com/sohamrp172-sys/TenantOS.git
cd TenantOS
```

### 2. Backend

```bash
cd backend
npm install
copy .env.example .env        # Windows
# cp .env.example .env        # macOS / Linux
# fill in MASTER_DB_URI and JWT_SECRET in .env
npm run seed                  # creates demo companies and users
npm run dev                   # http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

### Environment variables (`backend/.env`)

| Variable | Meaning | Example |
|----------|---------|---------|
| `MASTER_DB_URI` | MongoDB connection string (no database name) | `mongodb://localhost:27017` |
| `MASTER_DB_NAME` | Database that stores the company list | `tenantos_master` |
| `PORT` | Backend port | `5000` |
| `JWT_SECRET` | Long random secret for signing tokens | generate your own |
| `NODE_ENV` | `development`, `test` or `production` | `development` |
| `REGISTER_RATE_LIMIT_MAX` | Sign-ups allowed per IP per window | `10` |
| `REGISTER_RATE_LIMIT_WINDOW_MINUTES` | Length of that window in minutes | `60` |

`.env` is git-ignored. Never commit it.

---

## Demo Data (`npm run seed`)

> The seed script deletes existing tenants and users first. Only run it on a local or demo database.

| Company | Subdomain | Database | Status | Brand colour |
|---------|-----------|----------|--------|-------------|
| ABC Technologies | `abc` | `tenant_abc` | active | `#2563EB` (blue) |
| XYZ Solutions | `xyz` | `tenant_xyz` | active | `#16A34A` (green) |
| Infotact Solutions | `infotact` | `tenant_infotact` | **inactive** | `#6B7280` |

Demo users (password for all: `Password123!`):

| Tenant | Admin | Manager | Viewer |
|--------|-------|---------|--------|
| ABC | alice@abc.example.com | mark@abc.example.com | bob@abc.example.com |
| XYZ | carol@xyz.example.com | mina@xyz.example.com | dave@xyz.example.com |

---

## Trying Different Tenants Locally

Chrome and Firefox treat `*.localhost` as your machine automatically:

| URL | What you see |
|-----|-------------|
| http://abc.localhost:5173 | ABC Technologies — blue login page |
| http://xyz.localhost:5173 | XYZ Solutions — green login page |
| http://ghost.localhost:5173 | "Company not found" error page |
| http://infotact.localhost:5173 | "Account suspended" error page |

**Postman / curl** — on plain `localhost` only (not in production), send the header `x-tenant-id`:

```bash
curl http://localhost:5000/api/tenants/branding -H "x-tenant-id: abc"
```

If the hostname already has a subdomain, the header is ignored.

---

## API Reference

### Public routes (no auth needed)

| Method | URL | What it does |
|--------|-----|-------------|
| `GET` | `/api/health` | Returns `{ "status": "OK" }` |
| `POST` | `/api/tenants/register` | Creates a company and its first Admin user |
| `GET` | `/api/tenants/branding` | Company name, logo, colour, tagline |
| `GET` | `/api/tenant/info` | Same as above (alias used by the frontend) |
| `POST` | `/api/auth/login` | Verifies credentials, returns a signed JWT |
| `POST` | `/api/auth/register` | Creates a user inside the tenant database |

### Protected routes (JWT required)

| Method | URL | Roles | What it does |
|--------|-----|-------|-------------|
| `GET` | `/api/me` | Any | Returns the logged-in user's profile |
| `GET` | `/api/auth/me` | Any | Same via the auth router |

All other `/api/...` routes require a valid, active tenant.

### `POST /api/tenants/register`

```json
{
  "companyName": "New Co",
  "subdomain":   "new-co",
  "adminName":   "Nina Admin",
  "adminEmail":  "nina@newco.example.com",
  "password":    "at-least-8-characters"
}
```

| Status | Meaning |
|--------|---------|
| `201` | Company and first Admin created. Database is `tenant_new_co`. |
| `400` | Invalid input — response lists one error per bad field. |
| `409` | Subdomain already taken. |

### `POST /api/auth/login`

```json
{
  "email":    "alice@abc.example.com",
  "password": "Password123!"
}
```

| Status | Meaning |
|--------|---------|
| `200` | Returns `{ token, user: { id, name, email, role } }` |
| `401` | Wrong email or password. |
| `403` | Account deactivated. |

### Error codes

| Code | Meaning |
|------|---------|
| `400` | Missing tenant, bad input or malformed JSON |
| `401` | Missing, expired or invalid JWT |
| `403` | Inactive tenant, cross-tenant token or wrong role |
| `404` | Unknown subdomain or unknown route |
| `429` | Too many requests — check `Retry-After` header |
| `503` | Tenant registry or tenant database unreachable |

### Postman Collection

Import `docs/postman/TenantOS.postman_collection.json`.  
Run `npm run seed`, start the backend, then open the Collection Runner.  
Each request has built-in status-code checks. Request 7 uses a random subdomain so it always works on a fresh run.

### Request Logs

One line per request:

```
2026-12-24T16:45:12.123Z  abc  POST /api/auth/login  200  18ms
```

Bodies, headers and query strings are never logged — passwords and tokens stay out of the log file. Logging is disabled when `NODE_ENV=test`.

---

## Running the Tests

```bash
cd backend
npm test
```

No MongoDB installation needed — tests spin up a temporary in-memory server automatically. The first run downloads a MongoDB binary (~50 MB) and takes about a minute. Subsequent runs are fast.

### What the tests cover

| Suite | Tests |
|-------|-------|
| `extractSubdomain.test.js` | Subdomain parsing for all hostname formats |
| `middleware.test.js` | Rate limiter (429, window reset, isolated counters) and request logger |
| `api.test.js` | Health check, tenant resolution, branding, isolation (`tenant_abc` ≠ `tenant_xyz`), connection reuse, company registration, validation, reserved subdomains |
| `security.test.js` | Cross-tenant token block, expired token, tampered payload, wrong secret, RBAC (Admin / Manager / Viewer) |

**Total: 42 tests, 0 failures.**

### CI

Every push to any branch triggers the GitHub Actions workflow (`.github/workflows/ci.yml`).
The `Backend Tests` check must be green before a branch can be merged into `main`.

---

## Team

| Member | Role | Branch |
|--------|------|--------|
| Soham (Member 1) | Architecture, tenant middleware, auth integration, CI, deployment | `Soham` |
| Member 2 | Database design, Atlas setup, connection pooling, isolation tests | — |
| Shobhit (Member 3) | JWT auth, bcrypt, RBAC middleware, protected routes | `shobhit` |
| Deepak (Member 5) | Frontend UI — dashboards, user management, roles, branding, invitations, billing | `deepak` |

**Workflow:**
1. Work on your own branch and push daily.
2. Member 1 reviews and merges into `main`.
3. Each commit should be a meaningful change — the internship portal ignores commits under ~50 characters of diff.

---

## Acceptance Tests

### Week 1

- [x] `abc.localhost` resolves to ABC Technologies with blue branding
- [x] `xyz.localhost` resolves to XYZ Solutions with green branding
- [x] Unknown subdomain returns 404
- [x] Inactive tenant returns 403
- [x] React shows the correct company name and branding colours
- [x] Both tenants use the same React codebase

### Week 2

- [x] ABC connects only to `tenant_abc`; XYZ connects only to `tenant_xyz`
- [x] ABC cannot read XYZ's records and XYZ cannot read ABC's
- [x] Connections are reused — not recreated per request
- [x] JWT login returns a token containing `tenantId` and `role`
- [x] An ABC token used on `xyz.localhost` is blocked with 403
- [x] Expired and tampered tokens return 401
- [x] Admin-only routes return 403 for Viewer and Manager tokens
- [x] Frontend injects auth headers automatically via Axios interceptors
- [x] Dashboard shows company branding, user name and role after login
- [x] CI runs all tests on every push

---

## Security Status

### Done ✅

- Tenant resolved server-side from the hostname — never from the request body
- Database names validated; connection details never sent to the browser
- Passwords stored as bcrypt hashes; password field hidden from all queries by default
- JWT tokens include `tenantId`; cross-tenant use blocked with 403
- Role-based access control enforced server-side on every protected route
- Registration input validated with one error message per bad field
- 100 KB request body limit
- Rate limiting on company registration (default 10 per IP per hour)
- Error responses never expose stack traces in production
- Request logs never contain bodies, headers, tokens or query strings
- `.env` excluded from Git

### Still to do before production ⏳

- Rate limiting on login (current limit only covers registration)
- Move rate-limit store from in-memory to Redis (in-memory resets on restart; doesn't work across multiple server instances)
- Configure `trust proxy` behind Render / Railway
- HTTPS, secure cookies and strict CORS for the production domain
- Dependency vulnerability scanning (`npm audit`)
- Monitoring and alerting
- Independent security review
