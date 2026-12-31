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

### Proposed API shape

Use one endpoint, for example `POST /api/auth/login`, with credentials and a
requested application context (`store` or `admin`). The exact request and
response schemas are **Open**.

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

Both clients use the shared authentication system. A shared logout operation
(for example, `POST /api/auth/logout`) is **Proposed**. Its exact behavior
depends on the session/token mechanism, which remains **Open**.

### Security requirements and open decisions

- Use bcrypt to hash passwords and verify password attempts; never log or
  return plaintext passwords.
- Authorize every protected API request on the server, not just at login.
- A customer's role must never be accepted from client-provided data as proof
  of authorization.
- Choose bcrypt work factor, login rate limiting, session expiration, and
  password-reset policy before production use.
- **Open:** cookie-backed sessions versus tokens, session storage/revocation,
  CSRF protections, customer registration, and how the first admin account is
  provisioned.

## PostgreSQL

- PostgreSQL 18.7 is the configured local database image
  (`postgres:18.7-alpine`).
- Compose persists database files in a named volume.
- Inside the Compose network, the server reaches the database at `db:5432`.
- `DATABASE_URL` configures the server's Prisma PostgreSQL adapter. Compose
  provides the container URL; local Prisma CLI commands read the variable from
  the environment or an ignored `.env` file.
- The initial Prisma schema and migration cover products, categories,
  product/variant membership, and per-variant inventory. User, authentication,
  and order persistence and their API endpoints remain unimplemented.
- No production deployment target or URL is configured yet.

### Prisma workflow

Run these commands from `server/` with `DATABASE_URL` set:

- `npm run db:generate` generates the Prisma Client.
- `npm run db:migrate:dev -- --name <migration_name>` creates and applies a
  development migration.
- `npm run db:migrate:deploy` applies committed migrations in deployment
  environments.
- `npm run test:db` runs the focused PostgreSQL catalog/inventory integration
  test against the configured database.

The server's `dev`, `build`, and `typecheck` scripts generate Prisma Client
before using it. Do not commit `.env` files or database credentials. If a
custom PostgreSQL password contains URL-reserved characters, set
`DATABASE_URL` with the password percent-encoded and keep it consistent with
`POSTGRES_PASSWORD`.

## Decision updates

When an **Open** or **Proposed** item is decided, update this document and the
related product or database specification before relying on it in
implementation.
