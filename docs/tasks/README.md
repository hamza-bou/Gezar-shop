# Gezar task tracker

This tracker contains the project tasks. Each task has a sequential ID
(`T01`, `T02`, ...) and a detail file with its plan, acceptance criteria, and
status update log.

## Status lifecycle

Tasks move through these statuses in order:

1. **TO DO** — planned, not started.
2. **IN PROGRESS** — work has started.
3. **IMPLEMENTED** — the task's planned deliverable is complete.
4. **VERIFIED** — acceptance criteria and applicable checks pass.
5. **PUBLISHED** — the completed work is merged and available on `main`.
6. **LIVE IN PRODUCTION** — the production deployment is confirmed and the
   feature is checked in its live environment.

Append an entry to the task's update log whenever its status changes. Do not
mark work complete before its acceptance criteria are met.
`LIVE IN PRODUCTION` must not be used when the project has no configured
production environment.

Use the [task template](./TEMPLATE.md) when planning a new task. The workflow
skills are in [`.github/skills/`](../../.github/skills/) at the repository root.

## Task index

| ID | Task | Status | Depends on | Detail |
| --- | --- | --- | --- | --- |
| T01 | Finalize product and stock classification | VERIFIED | None | [T01 plan](./T01-finalize-product-and-stock-classification.md) |
| T02 | Bootstrap Prisma catalog and inventory schema | VERIFIED | T01 | [T02 plan](./T02-bootstrap-prisma-catalog-inventory-schema.md) |
| T03 | Build the public store catalog API | VERIFIED | T02 | [T03 plan](./T03-public-store-catalog-api.md) |
| T04 | Build the store product catalog page | VERIFIED | T03 | [T04 plan](./T04-store-product-catalog-page.md) |
| T05 | Add store category browsing and filtering | VERIFIED | T04 | [T05 plan](./T05-store-category-browsing.md) |
| T06 | Build shared authentication and admin access | VERIFIED | T02, T03 | [T06 plan](./T06-authentication-admin-access.md) |
| T07 | Build admin catalog, stock, and order management | VERIFIED | T02, T03, T06 | [T07 plan](./T07-admin-catalog-stock-and-orders.md) |
