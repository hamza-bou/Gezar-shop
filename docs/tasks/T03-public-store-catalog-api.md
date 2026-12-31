# T03 — Build the public store catalog API

| Field | Value |
| --- | --- |
| ID | T03 |
| Status | VERIFIED |
| Type | Backend implementation |
| Depends on | T02 |

## What are we building?

A read-only public catalog endpoint in `server/` for the store to retrieve
active products and their currently sellable variations, including each
variation's price per kilogram. Use the existing route → service → repository
→ Prisma layering. This task does not build frontend screens or catalog
management operations.

## Why are we building this? / Problem

The store has no backend source for product cards, variation choices, or
current prices. The initial catalog schema now exists, but exposing raw
database records directly to the client would bypass server-side business
rules and could show inactive or unavailable items. A stable public read API
lets the store display the agreed product/variation experience without
connecting to PostgreSQL.

## Working steps

1. Wait until T02 is `VERIFIED`; use its Prisma schema and current data model.
2. Add public `GET /api/catalog/products` and `GET /api/catalog/categories`
   routes, services, and repositories following the agreed backend dependency
   direction.
3. Return active products with their active, sellable variations and
   price-per-kilogram; list active categories without adding category
   filtering while taxonomy remains open.
4. Compute sale availability from each variation's own inventory balance.
   Since orders are whole kilograms, a variation is available only when
   `on_hand_kg - reserved_kg` is at least 1 kg.
5. Apply the owner's confirmed display rule: omit unavailable variations, and
   omit a product entirely if it has no available variations.
6. Serialize decimal prices without converting them to floating-point values.
   Keep exact response fields and error responses documented and consistent.
7. Add focused service/API tests for active filtering, independent
   availability, empty products, and decimal serialization; run server checks.
8. Update the product/API documentation with the confirmed sold-out display
   behavior and the implemented endpoint contract.

## Open questions

### Recommended defaults

- **Should category filtering be part of this endpoint?** **Recommended:** no;
  category taxonomy and product/category behavior are still open, so do not
  invent filters or customer-facing category semantics in T03.
- **How should prices be serialized?** **Recommended:** as decimal strings,
  preserving Prisma's exact decimal value instead of converting to a
  JavaScript floating-point number.
- **How should unexpected API errors be returned?** **Recommended:** a generic
  JSON error envelope with a stable code; log details server-side and do not
  expose internal errors to clients.

### Business questions for the owner

None. On 2026-12-31, the owner confirmed that the store should hide a product
card entirely when none of its variations is available.

## Scope

- Public read-only `GET /api/catalog/products` endpoint in `server/`.
- Public read-only `GET /api/catalog/categories` endpoint for active category
  IDs, names, and slugs.
- Layered route, service, and repository implementation using Prisma.
- Filtering inactive products/variations and unavailable variations based on
  independent stock and whole-kilogram sale rules.
- Focused backend tests and endpoint documentation.

## Out of scope

- Product, variation, or category create/update/delete endpoints.
- Admin authentication or authorization.
- Stock adjustment, reservation, or movement operations.
- Category taxonomy, category filtering, and category management.
- Store/admin frontend implementation.
- Orders, checkout, or payment.

## Acceptance criteria

- [x] T02 is `VERIFIED` before implementation begins.
- [x] `GET /api/catalog/products` is public and reads through the repository
      and service layers; no frontend connects directly to PostgreSQL.
- [x] Inactive products and inactive variations are not returned.
- [x] A variation is included only when its independent available stock
      (`on_hand_kg - reserved_kg`) is at least 1 kg.
- [x] A product with no available variations is omitted; products with at
      least one available variation retain that product and only the
      available variations.
- [x] Price-per-kilogram values preserve exact decimal precision in the API
      response.
- [x] Tests cover availability isolation between variations, filtering,
      products with no available variations, and decimal serialization.
- [x] Category semantics are not guessed or introduced by this endpoint.
- [x] `GET /api/catalog/categories` lists active categories without adding
      category filters or deciding category taxonomy.

## Dependencies

- T02 — bootstrap Prisma catalog and inventory schema. Implementation is
  gated on T02 reaching `VERIFIED`.

## Verification

- Run focused route/service/repository tests against PostgreSQL as appropriate.
- Run `npm run typecheck`, `npm run lint`, `npm run build`, and `npm run test:db`
  from `server/`.
- Review the response contract against the product specification and verify
  that no inactive or unavailable catalog data is exposed.
- Run `git diff --check`.

### Latest verification results

- `npm run typecheck`, `npm run lint`, `npm run test:db`, and `npm run build`
  passed from `server/`.
- Both PostgreSQL integration tests passed, including the public HTTP catalog
  contract, active/inactive filtering, exact 1 kg availability boundary,
  variant-level stock independence, sold-out product omission, and
  decimal-string price serialization.
- The category endpoint test confirms active categories are listed and
  inactive categories are hidden.
- Prisma schema validation passed, and `prisma migrate status` reports the
  database is up to date.
- `git diff --check` passed.

## Status update log

| Date | Status | Update |
| --- | --- | --- |
| 2026-12-31 | TO DO | Planned the public store catalog read API after the Prisma catalog/inventory schema. Owner confirmed that a product card is hidden when all of its variations are unavailable. Implementation waits for T02 verification. |
| 2026-12-31 | TO DO | Implementation request reviewed but not started: the prerequisite T02 is still IMPLEMENTED, not VERIFIED, because its dependency audit findings remain unresolved. No T03 application code was changed. |
| 2026-12-31 | IN PROGRESS | T02 is now VERIFIED after dependency remediation. Beginning the public store catalog endpoint and focused backend tests. |
| 2026-12-31 | IMPLEMENTED | Added the layered public catalog endpoint, stock-availability filtering, exact decimal price serialization, standardized logged server errors, integration coverage, and API documentation. Typecheck, lint, build, both PostgreSQL integration tests, and whitespace checks passed. |
| 2026-12-31 | IMPLEMENTED | Added `GET /api/catalog/categories` to expose active category IDs, names, and slugs without category filtering or taxonomy decisions; integration coverage confirms inactive categories are hidden. |
| 2026-12-31 | VERIFIED | Independently reviewed the route/service/repository flow and acceptance criteria. `npm run typecheck`, `npm run lint`, `npm run test:db`, `npm run build`, `npx prisma validate`, `npx prisma migrate status`, and `git diff --check` passed; both PostgreSQL integration tests passed. |
