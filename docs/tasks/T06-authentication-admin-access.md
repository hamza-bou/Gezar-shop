# T06 — Build shared authentication and admin access

| Field | Value |
| --- | --- |
| ID | T06 |
| Status | VERIFIED |
| Type | Backend and admin frontend implementation |
| Depends on | T02, T03 |

## What are we building?

Build the shared authentication foundation and the first protected entry point
for the admin application. The server will authenticate users, create and
revoke sessions, and enforce the agreed `customer` and `admin` roles. The
server will use database-backed sessions with an eight-hour lifetime and an
opaque session cookie that frontend JavaScript cannot read. The admin app will
provide a sign-in screen and a protected starter shell. The first
administrator will be created through a one-time local command that prompts
for an email and password.

This task prepares the admin app for future catalog management; it does not
add product, category, inventory, or order management screens.

## Why are we building this? / Problem

The admin app is currently a starter screen, and the server has no user or
session persistence. Without authentication and server-side authorization,
future admin operations cannot safely be exposed. A shared login API and
protected admin entry point establish that security boundary before adding
management features.

## Working steps

1. Confirm T02 and T03 are `VERIFIED`; review the agreed role rules and current
   server/admin application structure.
2. Add Prisma user and session persistence with a migration. Normalize email
   consistently, store only bcrypt password hashes, and persist session
   expiration and revocation data.
3. Add a one-time local CLI command that prompts for the first admin's email
   and password without echoing the password. Hash the password, create an
   active `admin` account only when no admin already exists, and never embed
   default credentials or expose a public bootstrap endpoint.
4. Implement the shared login API with an explicit application context
   (`store` or `admin`), plus current-session and logout endpoints. Use generic
   login failures and apply bounded login-attempt protection.
5. Add server middleware that authenticates persisted sessions and enforces
   the admin role for admin-only requests. Add a minimal protected admin
   session endpoint for the admin app to check access; never rely on frontend
   route guards as authorization.
6. Add React Router to `admin/`, create a login route and a protected starter
   shell, and use the shared API to check the session and log out.
7. Configure the admin development proxy for relative `/api` requests.
8. Add focused database/API and admin UI tests, document the auth contract and
   local first-admin setup, and verify denied and authorized access.

## Confirmed decisions

### Business questions for the owner

None. On 2027-01-01, the owner chose a one-time local CLI prompt for creating
the first admin account and database-backed cookie sessions with an
eight-hour lifetime.

### Implemented technical defaults

- Session cookies use `HttpOnly`, `SameSite=Lax`, `Path=/api`, and `Secure`
  when `NODE_ENV=production`. Login and logout enforce the configured
  `AUTH_ALLOWED_ORIGINS`.
- Bcrypt uses cost 12 by default (`BCRYPT_COST` accepts 10-15); login attempts
  are limited to five per IP per 15 minutes.

## Scope

- User and revocable session schema, migration, and persistence.
- Shared login, current-session, and logout API.
- Server-side authentication and admin-role middleware.
- First-admin provisioning through the selected local CLI prompt.
- Admin login screen, session check, logout, and protected starter shell.
- Admin development API proxy, focused tests, and directly related docs.

## Out of scope

- Customer registration, customer login screens, and password reset.
- Product, category, variation, inventory, order, and statistics management.
- Admin invitations or additional-admin management UI.
- Multi-factor authentication and production deployment configuration.
- Changes to the agreed `customer` and `admin` role permissions.

## Acceptance criteria

- [x] User and session data are persisted through Prisma schema migrations;
      plaintext passwords and raw session tokens are never stored.
- [x] Passwords are hashed and verified with bcrypt; login failures do not
      reveal whether an email address exists.
- [x] The shared login API supports `store` and `admin` contexts and enforces
      the agreed role matrix on the server.
- [x] Missing, expired, revoked, or invalid sessions cannot access protected
      admin requests; customers are denied admin access even if they bypass
      frontend routes. The protected admin session endpoint returns the
      authenticated admin identity and denies customers.
- [x] Login creates a bounded session cookie with the documented security
      attributes; logout revokes the session and the current-session endpoint
      accurately reports the authenticated user.
- [x] The first admin can be provisioned by the interactive local CLI command
      only when an admin does not already exist; no default credential or
      public bootstrap route is present.
- [x] The admin app has a usable login route and protected starter shell,
      with loading, invalid-credentials, and logged-out states.
- [x] Login attempts are rate-limited; tests cover credentials, session
      creation/revocation/expiry, admin/customer authorization, and bootstrap
      restrictions.
- [x] The admin app reaches the API through relative `/api` requests, and
      protected access is enforced by the server rather than only the UI.

## Dependencies

- T02 — bootstrap Prisma catalog and inventory schema.
- T03 — build the public store catalog API and the layered Express server.

## Verification

- Run Prisma validation and migration checks against PostgreSQL.
- Run server typecheck, lint, build, and auth/database integration tests.
- Run admin typecheck, lint, tests, and production build.
- Exercise first-admin creation, login, current-session check, logout, expired
  sessions, customer denial, and admin access in API tests.
- Verify the admin login and protected route in the browser at mobile and
  desktop widths, including loading and invalid-credentials states.
- Run `git diff --check`.

## Status update log

| Date | Status | Update |
| --- | --- | --- |
| 2027-01-01 | TO DO | Planned the shared authentication and admin-access foundation before admin catalog management. The owner chose a one-time local CLI prompt for the first admin account. |
| 2027-01-01 | IN PROGRESS | The owner confirmed database-backed cookie sessions with an eight-hour lifetime and the local CLI bootstrap. Beginning the user/session schema, authentication API, and protected admin entry point. |
| 2027-01-01 | IMPLEMENTED | Added migrated user/session persistence, the shared role-aware auth API, one-time masked CLI provisioning, a protected admin login shell, integration/UI tests, and setup documentation. |
| 2027-01-01 | VERIFIED | `NODE_ENV=production npm run test:db` passed (3/3); server lint/build and Prisma migration status passed. Admin typecheck/lint/build passed and UI tests passed (4/4). Browser checks exercised loading, invalid credentials, login, protected shell, and logout at 360px and 1280px CSS widths with no overflow; `git diff --check` passed. |
| 2027-01-01 | VERIFIED | Follow-up Docker testing fixed stale dependency volumes and isolated the container database URL from the host `.env`. Compose now starts all four services, resolves the auth dependencies, and reports no pending migrations; the live login API returns the expected generic invalid-credentials response. |
