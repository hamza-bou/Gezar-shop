# Architecture and security decisions

This document records the current application boundaries and the agreed
authentication and authorization behavior. Proposed designs remain subject to
confirmation.

## System architecture

### Agreed technology decisions

| Area | Decision |
| --- | --- |
| Customer storefront | React, Vite, and TypeScript in `store/` |
| Shop administration | React, Vite, and TypeScript in `admin/` |
| Frontend routing | React Router in each frontend |
| Backend API | Express and TypeScript in `server/` |
| ORM and migrations | Prisma |
| Database | PostgreSQL 18.7 |
| Local orchestration | Docker Compose |
| Type safety | Strict TypeScript; explicit `any` is rejected by lint |

### Agreed boundaries

- The store and admin are separate client applications.
- Both clients call the same backend server.
- The server owns business rules, authentication, authorization, and access to
  persisted data.
- Clients must not connect directly to PostgreSQL or be the only enforcement
  point for permissions or stock/pricing rules.
- PostgreSQL is the source of truth for persistent users, products, stock, and
  orders.

### Frontend structure

- **Agreed:** React Router owns route definitions in both `store/` and `admin/`.
- **Agreed:** Route-level containers compose reusable UI components; avoid
  putting an entire feature or page into one large component.
- **Recommended default:** Keep state local to the smallest component or
  route that needs it. Introduce shared state only when multiple routes or
  features genuinely need the same state.
- **Open:** No global state-management library has been selected.

### Backend layers

**Agreed dependency direction:**

```text
Express route/handler -> service (business rules) -> repository -> Prisma -> PostgreSQL
```

- Route handlers are thin HTTP adapters: parse/validate request input, call
  services, and map results/errors to HTTP responses.
- Services own business rules and orchestration. They do not execute database
  queries directly.
- Repositories own persistence operations and use Prisma.
- Prisma schema and Prisma migrations are the source of truth for database
  structure and schema changes.
- Avoid raw SQL. Use it only when Prisma cannot reasonably express a required
  operation, and document the reason and test it.

### Request flow

```text
Store ─┐
       ├── HTTP API ──> Express route/handler
Admin ─┘                       │
                          service
                              │
                         repository
                              │
                            Prisma
                              │
                         PostgreSQL
```

### Open technical decisions

- Request validation library.
- Production hosting, deployment, backups, and observability.
- Global frontend state-management library, if a concrete need arises.

For the public catalog API, unhandled server errors use a generic JSON error
envelope and are logged server-side; this does not select a general request
validation library.

## Authentication

### Agreed behavior

- Store and admin use the same login endpoint; there are not separate
  role-specific login endpoints.
- Passwords are handled by the server. Store only a password hash, never a
  plaintext password.
- **bcrypt** is the intended password-hashing approach.
- The same user can sign in to the store or admin application according to
  their role.
- The first administrator is provisioned through a one-time local CLI command
  that prompts for an email and password; the password is hashed, and no
  default credentials or public bootstrap endpoint are provided.
- Sessions are stored in the database, use an opaque cookie unavailable to
  frontend JavaScript, and expire after eight hours.

### API contract

The shared `POST /api/auth/login` request body is
`{ "email": string, "password": string, "context": "store" | "admin" }`.
Email addresses are trimmed and lowercased before lookup. Success returns
`{ "user": { "id": string, "email": string, "role": "customer" | "admin" } }`
and sets the session cookie. Invalid credentials return a generic `401`;
customers requesting the `admin` context receive `403`.

`GET /api/auth/me` returns the current authenticated user.
`POST /api/auth/logout` revokes the current database session, clears the cookie,
and returns `204`. The protected `GET /api/admin/session` endpoint returns the
authenticated admin identity and is the admin app's session check.

Protected catalog, stock, and order management is exposed below
`/api/admin/manage/*` and is additionally enforced with `requireAdmin` even
though the admin frontend has route guards. All mutations use validated
input and repository/service business rules; catalog relationships, inventory
changes, stock movements, order snapshots, and order transitions are
transactional where multiple records change together.

The server must authenticate the credentials and authorize access to the
requested application:

| Role | Store application | Admin application |
| --- | --- | --- |
| `customer` | Allowed | Denied |
| `admin` | Allowed | Allowed |

A customer attempting to sign in through the admin application must not gain
admin access. The server must enforce this rule; hiding or guarding admin
screens in the client is not sufficient.

### Logout

Both clients use the shared logout operation. Login and logout require an
`Origin` header matching `AUTH_ALLOWED_ORIGINS`; local defaults allow the
store and admin Vite origins.

### Security requirements and open decisions

- Use bcrypt to hash passwords and verify password attempts; never log or
  return plaintext passwords.
- The default bcrypt work factor is 12, configurable through `BCRYPT_COST`
  within the supported range 10-15.
- Login is limited to five attempts per source IP per 15-minute window.
- Sessions contain a random opaque token in the browser; only its SHA-256
  hash is persisted. The cookie is `HttpOnly`, `SameSite=Lax`, scoped to
  `/api`, and `Secure` when `NODE_ENV=production`; its lifetime is eight
  hours.
- Authorize every protected API request on the server, not just at login.
- A customer's role must never be accepted from client-provided data as proof
  of authorization.
- **Open:** CSRF protections for future state-changing business endpoints,
  customer registration, and password-reset policy.

## PostgreSQL

- PostgreSQL 18.7 is the configured local database image
  (`postgres:18.7-alpine`).
- Compose persists database files in a named volume.
- Inside the Compose network, the server reaches the database at `db:5432`.
- `DATABASE_URL` configures the server's Prisma PostgreSQL adapter. Compose
  provides the container URL; local Prisma CLI commands read the variable from
  the environment or an ignored `.env` file.
- Prisma migrations cover products, categories, product/variant membership,
  per-variant inventory, users, and database-backed authentication sessions.
  Order persistence and its API endpoints remain unimplemented.
- No production deployment target or URL is configured yet.

### Prisma workflow

Run these commands from `server/` with `DATABASE_URL` set:

- `npm run db:generate` generates the Prisma Client.
- `npm run db:migrate:dev -- --name <migration_name>` creates and applies a
  development migration.
- `npm run db:migrate:deploy` applies committed migrations in deployment
  environments.
- `npm run test:db` runs the focused PostgreSQL catalog/inventory integration
  and authentication integration tests against the configured database.
- `npm run auth:create-admin` interactively provisions the first admin account
  when no admin exists. Run it from `server/`; the password prompt is masked.

The server's `dev`, `build`, and `typecheck` scripts generate Prisma Client
before using it. Do not commit `.env` files or database credentials. If a
custom PostgreSQL password contains URL-reserved characters, set
`DATABASE_URL` with the password percent-encoded and keep it consistent with
`POSTGRES_PASSWORD`.

## Decision updates

When an **Open** or **Proposed** item is decided, update this document and the
related product or database specification before relying on it in
implementation.
