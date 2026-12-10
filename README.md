# TenantOS – Multi-Tenant B2B SaaS Platform

TenantOS is a multi-tenant B2B SaaS platform where multiple companies share
one application but keep their data completely separate.

---

## Project Structure

```
TenantOS/
├── backend/      Express.js + MongoDB REST API
├── frontend/     React.js + Vite SPA
└── README.md
```

---

## Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Backend    | Node.js, Express.js               |
| Database   | MongoDB, Mongoose                 |
| Frontend   | React.js, Vite, Context API       |
| Auth       | JWT, bcrypt (Week 2+)             |
| Security   | Subdomain-based tenant resolution |

---

## How Multi-Tenancy Works

1. Each company gets a subdomain: `abc.localhost`, `xyz.localhost`
2. The backend reads the subdomain from the request hostname
3. It looks up the tenant in the **master database** (`tenantos_master`)
4. It connects to that tenant's **private database** (`tenant_abc`, `tenant_xyz`)
5. All queries run against that tenant's database only

---

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB running locally (or MongoDB Atlas URI)

### Backend

```bash
cd backend
npm install
cp .env.example .env        # then fill in your values
npm run seed                # creates ABC and XYZ tenant records
npm run dev                 # starts on http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev                 # starts on http://localhost:5173
```

### Test tenants (add to your hosts file or use Chrome's localhost support)

| Subdomain         | Company          |
|-------------------|------------------|
| abc.localhost     | ABC Technologies |
| xyz.localhost     | XYZ Solutions    |

---

## Team Branches

| Branch                   | Owner       | Responsibility             |
|--------------------------|-------------|----------------------------|
| `main`                   | Team Lead   | Stable, reviewed code only |
| `member-1-architecture`  | Member 1      | Project setup, structure   |
| `member-2-database`      | Member 2     | DB models, seed scripts    |
| `member-3-backend`       | Member 3     | Middleware, routes, controllers |
| `member-4-frontend`      | Member 4    | React app, context, pages  |
| `member-5-dashboard`     | Member 5    | Dashboard (later phase)    |

---

## Week 1 Acceptance Tests

- `abc.localhost` → resolves to ABC Technologies
- `xyz.localhost` → resolves to XYZ Solutions
- Unknown subdomain → 404 error page
- Inactive tenant → 403 error page
- Both tenants use the same React codebase

## Week 2 Acceptance Tests

- ABC connects only to `tenant_abc`
- XYZ connects only to `tenant_xyz`
- Cross-tenant data access is impossible
- Connections are reused (not recreated per request)
- Each tenant displays its own logo and primary color
