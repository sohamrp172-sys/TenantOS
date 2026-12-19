# TenantOS – Multi-Tenant B2B SaaS Platform

TenantOS is one web application that many companies (tenants) use at the same
time. Each company has its own subdomain, users, branding and **its own MongoDB
database**, so one company can never read another company's data.

Example: `abc.tenantos.com` shows ABC Technologies (blue). `xyz.tenantos.com`
shows XYZ Solutions (green). Same code, separate data.

---

## Project Structure

```
TenantOS/
├── backend/
│   └── src/
│       ├── config/        masterDb.js – connects to tenantos_master
│       ├── models/        Tenant.js (master DB), tenantModels.js, tenant/userSchema.js
│       ├── middleware/    tenantResolver.js – finds the tenant for every request
│       ├── services/      dbConnectionManager.js (connection pool), tenantProvisioning.js
│       ├── controllers/   tenantController.js
│       ├── routes/        tenantRoutes.js
│       ├── seed/          seedTenants.js – demo data
│       ├── tests/         automated tests (node:test)
│       ├── app.js         Express app
│       └── server.js      starts the server
├── frontend/              React + Vite app (one codebase for every tenant)
└── README.md
```

---

## Tech Stack

| Layer    | Technology                           |
|----------|--------------------------------------|
| Backend  | Node.js, Express.js                  |
| Database | MongoDB, Mongoose                    |
| Frontend | React.js, Vite, React Router, Context API |
| Auth     | JWT + bcrypt (Member 3's branch, merged in Week 2) |
| Billing  | Stripe test mode (Week 4)            |

---

## How a Request Is Handled

```
Browser (abc.localhost:5173)
   → backend reads the subdomain "abc" from the hostname
   → looks up "abc" in the master database (tenantos_master)
   → unknown tenant → 404, inactive tenant → 403
   → opens (or reuses) the connection to that tenant's database (tenant_abc)
   → sets req.tenant and req.tenantDb
   → the controller reads and writes only inside tenant_abc
```

Rules the code follows:

- The tenant is decided by the backend from the hostname, never from the
  request body or a value the browser invents.
- The database name always comes from the master database record.
  `getConnection()` also refuses any name that is not shaped like `tenant_xxx`.
- Controllers get tenant models with `getTenantModel(req.tenantDb, 'User')`,
  so a query can only run on the current tenant's database.
- API responses never include `dbName`, password hashes or other internal fields.

---

## Setup (Windows, macOS, Linux)

### 1. Install the tools

| Tool | Where to get it |
|------|-----------------|
| Node.js 20 or newer (LTS) | https://nodejs.org |
| Git | https://git-scm.com |
| MongoDB Community Server | https://www.mongodb.com/try/download/community |
| Postman (to test APIs) | https://www.postman.com/downloads |

MongoDB on Windows: choose the `.msi` installer, pick **Complete**, keep
**Install MongoD as a Service** ticked, and tick **MongoDB Compass** (a viewer
for your databases). Check it is running: `netstat -an | findstr 27017` should
show `LISTENING`.

No local MongoDB? Create a free cluster on MongoDB Atlas and paste its
connection string into `MASTER_DB_URI` below.

### 2. Backend

```bash
cd backend
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
npm run seed                # creates ABC, XYZ, Infotact + demo users
npm run dev                 # http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

### Environment variables (`backend/.env`)

| Variable | Meaning | Example |
|----------|---------|---------|
| `MASTER_DB_URI` | MongoDB connection string (server only, no database name) | `mongodb://localhost:27017` |
| `MASTER_DB_NAME` | Database that stores the tenant list | `tenantos_master` |
| `PORT` | Backend port | `5000` |
| `NODE_ENV` | `development`, `test` or `production` | `development` |
| `REGISTER_RATE_LIMIT_MAX` | Company sign-ups allowed per IP per window | `10` |
| `REGISTER_RATE_LIMIT_WINDOW_MINUTES` | Length of that window | `60` |
| `JWT_SECRET` | Long random secret for login tokens | generate your own |

`.env` is ignored by Git. Never commit it.

---

## Demo Data (from `npm run seed`)

The seed script **deletes existing tenants and users first**. Use it on a local
or demo database only.

| Company | Subdomain | Database | Status | Color |
|---------|-----------|----------|--------|-------|
| ABC Technologies | `abc` | `tenant_abc` | active | `#2563EB` |
| XYZ Solutions | `xyz` | `tenant_xyz` | active | `#16A34A` |
| Infotact Solutions | `infotact` | `tenant_infotact` | **inactive** | `#6B7280` |

Demo users (password for all: `Password123!`):

| Tenant | Admin | Manager | Viewer |
|--------|-------|---------|--------|
| ABC | alice@abc.example.com | mark@abc.example.com | bob@abc.example.com |
| XYZ | carol@xyz.example.com | mina@xyz.example.com | dave@xyz.example.com |

---

## Trying Different Tenants Locally

Chrome and Firefox treat `*.localhost` as your own machine, so these work with
no setup:

- http://abc.localhost:5173 → ABC Technologies (blue)
- http://xyz.localhost:5173 → XYZ Solutions (green)
- http://ghost.localhost:5173 → "Company not found" page
- http://infotact.localhost:5173 → "Account suspended" page

**Postman / curl** do not always resolve `*.localhost`. On `localhost` only, and
only when `NODE_ENV` is not `production`, send the header `x-tenant-id: abc`:

```bash
curl http://localhost:5000/api/tenants/branding -H "x-tenant-id: abc"
```

If the hostname already contains a subdomain, the header is ignored.

---

## API Reference

| Method | URL | Tenant needed? | What it does |
|--------|-----|----------------|--------------|
| GET | `/api/health` | No | Returns `{ "status": "OK" }` |
| POST | `/api/tenants/register` | No | Creates a company and its first Admin |
| GET | `/api/tenants/branding` | Yes | Company name, logo, color, tagline |
| GET | `/api/tenant/info` | Yes | Same as above (used by the current frontend) |

Any other `/api/...` route needs a valid, active tenant first.

### `POST /api/tenants/register`

```json
{
  "companyName": "New Co",
  "subdomain": "new-co",
  "adminName": "Nina Admin",
  "adminEmail": "nina@newco.example.com",
  "password": "at-least-8-characters"
}
```

- `201` company created. Its database is `tenant_new_co`. The first user has the Admin role and a bcrypt-hashed password.
- `400` invalid input. The response lists one message per bad field.
- `409` the subdomain is already taken.

### Error responses

| Code | Meaning |
|------|---------|
| 400 | No tenant in the request, or invalid input |
| 403 | The tenant exists but is inactive |
| 404 | Unknown subdomain or unknown route |
| 429 | Too many sign-ups from one IP (default 10 per hour, see `Retry-After`) |
| 503 | The tenant registry or tenant database is unreachable |

### Postman

Import `docs/postman/TenantOS.postman_collection.json`. Start the backend and
run `npm run seed`, then open the Collection Runner and run all requests. Each
one has checks for the expected status code. Request 7 uses a random subdomain,
so it works on every run.

### Logs

The backend prints one line per request, for example
`2026-12-17T15:30:12.456Z abc GET /api/tenants/branding 200 6ms`. Request
bodies, headers and query strings are never logged, so passwords and tokens stay
out of the logs. Logging is off when `NODE_ENV=test`.

---

## Running the Tests

```bash
cd backend
npm test
```

The tests start a temporary in-memory MongoDB, so you do **not** need MongoDB
running. The first run downloads a MongoDB binary and takes a minute. They check:

- Tenant resolution: ABC, XYZ, unknown (404), inactive (403), no tenant (400)
- The development header, and that it is ignored in production
- `req.tenantDb` points at the right database: ABC sees only ABC users, XYZ only XYZ users
- Connections are reused, even when requests arrive at the same moment
- Company registration creates a separate database with a hashed password
- Responses never contain `dbName` or `_id`

---

## Team Branches and Workflow

| Member | Area | Branch |
|--------|------|--------|
| Member 1 (Soham) | Architecture, tenant middleware, integration, deployment | `Soham` |
| Member 2 | Database design, pooling, isolation tests | to be confirmed |
| Member 3 (Shobhit) | JWT, bcrypt, RBAC | `shobhit` |
| Member 4 (Sukanta) | React frontend, branding | `sukanta` |
| Member 5 (Deepak) | Dashboards, invitations, Stripe | `deepak` |

1. Work on your own branch and push it.
2. Member 1 reviews and merges into `main`.
3. Commit every working day. Each commit should change 50+ characters, because the internship portal ignores smaller ones.

---

## Week 1 Acceptance Tests

- `abc.localhost` resolves to ABC Technologies
- `xyz.localhost` resolves to XYZ Solutions
- Unknown subdomain returns 404
- Inactive tenant returns 403
- React shows the correct company name
- Both tenants use the same React codebase

## Week 2 Acceptance Tests

- ABC connects only to `tenant_abc`
- XYZ connects only to `tenant_xyz`
- ABC cannot read XYZ's records, and XYZ cannot read ABC's
- Connections are reused, not recreated per request
- ABC and XYZ show different logos and colors
- The frontend never chooses the database

---

## Security Status

Done:

- Tenant is resolved server-side and checked against the master database
- Database names validated, and no connection details sent to the browser
- Passwords stored as bcrypt hashes
- Registration input validated, with a 100 KB request body limit
- Error responses do not expose stack traces in production
- `.env` is excluded from Git

Still to do before this could be called production-ready:

- Login-token check that blocks a token from one tenant on another (Week 2, Member 3 and 1)
- Role permission checks (RBAC) on every protected route (Week 3)
- Rate limiting on login. Registration has an in-memory limit that resets on restart and is per server instance. Use a shared store such as Redis in production, and configure Express "trust proxy" behind Render.
- HTTPS, secure cookies and strict CORS for the real domain
- Dependency scanning, request logging and monitoring
- An independent security review
