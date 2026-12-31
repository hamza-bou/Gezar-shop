# T02 — Bootstrap Prisma catalog and inventory schema

| Field | Value |
| --- | --- |
| ID | T02 |
| Status | TO DO |
| Type | Backend and database implementation |
| Depends on | T01 |

## What are we building?

The first Prisma-backed PostgreSQL schema and migration for the product
catalog, categories, sellable variations, and independently tracked inventory.
This task adds the Prisma data layer to `server/`; it does not add catalog API
endpoints or frontend screens.

## Why are we building this? / Problem

PostgreSQL currently runs in Docker, but Gezar has no Prisma schema, migrations,
or application database access. The store and admin therefore have no durable
source for products or stock. The catalog taxonomy must first be finalized by
T01 so the schema represents the actual sellable items rather than guesses.

## Working steps

1. Wait until T01 is `VERIFIED` and use its agreed taxonomy and stock
   classification as the schema input.
2. Add Prisma to `server/` and configure its PostgreSQL datasource from the
   existing database environment, using a connection URL supplied through
   environment configuration.
3. Model products, categories, product/category membership, sellable
   variations, and inventory according to T01.
4. Ensure each sellable item has an independent inventory balance; category
   totals remain derived summaries, not stored shared stock.
5. Add MAD-denominated price-per-kilogram fields using Prisma's exact decimal
   type. Keep customer order quantities as whole kilograms.
6. Create the initial Prisma migration and generate the Prisma Client.
7. Validate and apply the migration against the PostgreSQL 18.7 Compose
   database, then add focused checks for schema constraints and generated
   client use.
8. Document the schema/migration workflow and run the relevant server checks.

## Open questions

### Recommended defaults

- **What decimal scale should prices use?** **Recommended:** Prisma `Decimal`
  mapped to PostgreSQL `NUMERIC(12, 2)`, with amounts denominated in the now
  agreed currency, MAD. Confirm the scale/rounding behavior before price
  calculation is implemented.
- **How should database migrations be applied?** **Recommended:** use
  `prisma migrate dev` only in development and `prisma migrate deploy` in
  deployment environments; never edit a live database schema manually.
- **How should the connection be configured?** **Recommended:** read a
  `DATABASE_URL` from environment configuration and keep credentials out of
  source control.

### Business questions for the owner

None for T02. Product/category/variation mapping is a prerequisite owned by
T01; prices use the owner-confirmed currency MAD. Do not start implementation
until T01 is complete.

## Scope

- Prisma setup in `server/`.
- Initial Prisma schema and migration for products, categories, sellable
  variations, and per-sellable-item stock.
- Exact-decimal MAD price-per-kilogram storage.
- Prisma Client generation and local PostgreSQL migration workflow.

## Out of scope

- User, authentication/session, order, and order-item schemas.
- Product or inventory API endpoints and repository business operations.
- Store/admin UI.
- Checkout, payment, stock reservation policy, and price rounding behavior.

## Acceptance criteria

- [ ] T01 is verified and its agreed product taxonomy is used without
      reinterpreting it.
- [ ] Prisma is configured for the existing PostgreSQL 18.7 database without
      committing credentials.
- [ ] Prisma schema represents the agreed products, categories, variations,
      MAD price-per-kilogram, and independent stock balances.
- [ ] Whole-kilogram order quantity is represented as an integer wherever
      included; no fractional sales quantity is introduced.
- [ ] A Prisma migration applies to a clean local database and Prisma Client
      generation succeeds.
- [ ] Relevant server type-check, lint, and focused schema tests pass.
- [ ] The database specification matches the implemented schema; undecided
      scale/rounding and stock reservation policies remain explicitly open.

## Dependencies

- T01 — finalize product and stock classification.

## Verification

- `npx prisma validate`
- Generate Prisma Client from the schema.
- Apply the migration to a clean PostgreSQL 18.7 Compose database.
- Run server type-check, lint, and focused persistence/schema tests.
- Confirm generated migration and schema changes contain no credentials.

## Status update log

| Date | Status | Update |
| --- | --- | --- |
| 2026-12-31 | TO DO | Planned as the first database implementation task after T01. Owner confirmed MAD as the price currency. No implementation is claimed complete. |
