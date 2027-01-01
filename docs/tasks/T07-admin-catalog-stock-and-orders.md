# T07 — Build admin catalog, stock, and order management

| Field | Value |
| --- | --- |
| ID | T07 |
| Status | VERIFIED |
| Type | Admin, backend, database, and API implementation |
| Depends on | T02, T03, T06 |

## What are we building?

Build the first complete operational management area in the protected admin
application. Administrators will manage categories, products, product
variations, category assignments, and independent inventory stock. They will
also view and advance shop orders through the agreed lifecycle.

The implementation will affect `admin/`, `server/`, and the Prisma database
schema. The public store catalog will reflect active catalog records and
server-side stock availability, while server-side authorization and validation
remain the authority for every management operation.

## Why are we building this? / Problem

T06 added protected admin access but the dashboard is still only a starter
shell. Owners cannot currently maintain the real category taxonomy, add or
disable products and variations, adjust available meat stock, or manage
customer orders. This task replaces that blocker with the core back-office
work needed to operate the Gezar shop.

## Working steps

1. Confirm T06 is `VERIFIED` and review the existing catalog, stock,
   authentication, and order specifications.
2. Extend the Prisma schema with any additional catalog and order structures,
   migrations, constraints, and indexes needed for category management,
   product/variation management, stock adjustments, stock movement audit
   history, orders, and order items.
3. Build protected repository/service/route layers for admin category,
   product, variation, stock, and order operations. Keep public catalog reads
   separate from privileged management operations.
4. Enforce admin-role middleware on every admin mutation and query. Use
   transactions for stock adjustments and order lifecycle transitions.
5. Implement category create/update/activation and product-category
   assignments. Product, variation, category, and stock names are owner-data,
   not hard-coded frontend values.
6. Implement product and variation create/update/activation. Preserve
   independent per-variation stock and MAD prices. Do not expose or accept
   stock, prices, or roles calculated only in the client.
7. Implement stock adjustment flows for on-hand kilograms and optional
   reserved kilograms when stock operations are valid. Record actor-attributed
   stock movement history for every successful adjustment.
8. Implement order persistence and read/list/detail APIs with one or more
   snapshots for product name, variation name, quantity, unit price, and line
   total. Server-side calculations and lifecycle validation remain authoritative.
9. Implement admin screens for catalog navigation, category management,
   product and variation management, stock management, order list/detail, and
   order lifecycle actions.
10. Add loading, empty, validation, success, permission-denied, and API-error
    states. Verify keyboard operation and responsive behavior in the admin app.
11. Add focused database, API, service, and UI tests; run server/admin checks
    and update the directly related specifications.

## Open questions

### Recommended defaults

- **Should records be hard-deleted?** **Recommended:** use deactivate/archive
  behavior only in this task. This keeps public catalog results, relationships,
  and order snapshots intact. No irreversible delete operations are needed.
- **Should stock adjustments be audited?** **Recommended:** yes. Create
  append-only stock movement records with actor, direction or delta, reason,
  resulting on-hand/reserved values, and timestamp. Customer and admin stock
  mutations must use the same transactional invariant checks.
- **Who may manage order transitions?** **Recommended:** authenticated admins
  only. Customers cannot advance or cancel orders in T07.
- **How should category names be identified?** **Recommended:** category name
  and slug remain owner-entered data; no fixed production taxonomy is
  hard-coded. Slugs continue to use lowercase letters, digits, and single
  hyphens.
- **How should order stock be reserved or deducted?** **Recommended:** defer
  payment and reservation timing policy to the implementation service only
  after the order rules are decided. T07 should enforce lifecycle transitions
  and stock invariant checks without inventing a refund or delivery refund
  workflow.

### Business questions for the owner

None. On 2027-01-01, the owner confirmed that T07 should cover categories,
products and variations, inventory stock, and orders together. The owner also
confirmed deactivation/archive instead of hard deletion, stock movement audit
history, and admin-only order lifecycle management.

The existing open product and order specifications still contain:
maximum order quantity, price decimal rounding, stock reservation/deduction
timing, and delivery/refund effects. T07 will use explicit, tested defaults
for MVP behavior only where those choices do not conflict with the agreed
whole-kilogram and lifecycle rules.

## Scope

- Protected admin category list and create/update/activate flows.
- Protected product and variation list/create/update/activate flows.
- Product-category assignment management and public-catalog effect.
- Per-variation inventory read, adjustment, and stock-movement audit.
- Database constraints for valid stock quantities and reserved stock.
- Order schema, order item snapshots, order list/detail, and lifecycle actions.
- Admin-only server enforcement for every management operation.
- Admin navigation and responsive management screens.
- Operational dashboard KPIs, last-seven-days revenue, order-status distribution,
  top products, and recent orders based on live API data (follow-up UI refinement).
- Focused database, server API/service, and admin UI tests.
- Directly related architecture, database, product, and task documentation.

## Out of scope

- Public customer checkout, cart persistence, payment, and address capture.
- Customer order history or customer-initiated cancellations.
- Configurable date-range reporting, exports, forecasting, and advanced analytics.
- Admin invitations or additional-admin role management.
- Hard deletion of categories, products, variations, stock records, or orders.
- Refund, failed-delivery, return, re-delivery, and non-agreed order states.
- MFA and production deployment configuration.

## Acceptance criteria

- [x] Every admin category, product, variation, stock, and order operation is
      denied to unauthenticated and customer sessions by the server.
- [x] Administrators can create and update categories, including activation
      state and slug, without fixed production taxonomy names in the UI.
- [x] Administrators can create and update products and variations, including
      names, descriptions, MAD price per kilogram, activation state, and
      category assignments.
- [x] Product and variation changes preserve independent six-combination stock
      and do not overwrite another product/variation combination.
- [x] Stock adjustments are transactional; on-hand and reserved stock remain
      nonnegative and `reserved_kg <= on_hand_kg`. Successful adjustments
      create actor-attributed audit records.
- [x] Public store catalog responses immediately reflect active/deactivated
      categories and products, active variations, valid prices, and available
      stock.
- [x] Orders and order items persist immutable product/variation name and price
      snapshots and positive whole-kilogram quantities.
- [x] Admin order transitions are server-validated as
      `NEW -> PREPARED -> CANCELLED` or
      `NEW -> PREPARED -> OUT_FOR_DELIVERY -> DELIVERED`; terminal states cannot
      change again.
- [x] The admin app provides usable catalog, stock, and order screens with
      loading, empty, validation, success, denied, and API-error states.
- [x] The operational dashboard derives sales and order summaries from API
      data and presents the requested seven-day sales trend without fabricated
      business metrics.
- [x] Database/API and frontend tests cover authorization, CRUD or
      activation behavior, stock invariants, audit records, order snapshots,
      lifecycle rejection, and public catalog consistency.
- [x] Admin pages support keyboard operation and have no horizontal overflow
      at narrow mobile widths and desktop widths.

## Dependencies

- T02 — Prisma catalog and inventory schema.
- T03 — public store catalog API.
- T06 — shared authentication and protected admin entry point.

## Verification

- `npx prisma validate` passed; `npx prisma migrate status` reports all three
  migrations applied and the database up to date.
- Server TypeScript source and test typechecks passed. The compiled server
  build (`npx tsc -p tsconfig.json`) passed, as did `npm run lint` and all four
  database/API integration tests.
- Admin production build passed; all 12 admin UI tests passed; admin lint
  passed with existing `react(set-state-in-effect)` warnings.
- Store build, lint, and all five store UI tests passed.
- Integration coverage exercises unauthenticated and customer denial,
  category/product/variation updates and activation, category assignment,
  stock invariants and actor-attributed audit rows, public catalog visibility,
  whole-kilogram validation, order snapshots/details, both lifecycle paths,
  and terminal-state rejection.
- Browser smoke checks used representative API responses in the local admin
  app. Dashboard, category/product/client/order forms, inventory, tables, and
  order details had no document overflow at 320 CSS px and 1280+ CSS px;
  keyboard tabbing between category name and generated slug was confirmed.
- `git diff --check` passed.
- The package shortcut `npm run test:db` could not run its initial
  `prisma generate`: the existing generated file
  `server/src/generated/prisma/models/AuthSession.ts` is owned by `root`.
  Equivalent source/test typechecks and the same database/API integration
  suite were run directly against the already-generated client and passed.

## Status update log

| Date | Status | Update |
| --- | --- | --- |
| 2027-01-01 | TO DO | Planned T07 to cover admin category, product/variation, inventory stock, and order management together. The owner confirmed deactivation/archive behavior, stock-movement audit history, and admin-only order lifecycle management. |
| 2027-01-01 | IN PROGRESS | Implementation started for protected catalog, stock, audit, and order management across the server, database, and admin application. |
| 2027-01-01 | IMPLEMENTED | Added Prisma order/stock-movement models and migration, protected admin management APIs, transactional stock/order behavior, and responsive catalog, inventory, and order screens. Server integration tests pass 4/4 and admin UI tests pass 4/4; browser smoke checks confirmed the routes and no horizontal overflow in the shared viewport. |
| 2027-01-01 | IMPLEMENTED | Added inline admin category editing for name and slug while preserving active/deactivate controls; no hard-delete route was introduced. Category edit UI tests and admin build pass. |
| 2027-01-01 | IMPLEMENTED | Added inline edit controls for products and variations, including names, descriptions, category assignments, MAD price per kilogram, and activate/deactivate state. No hard-delete route was introduced. |
| 2027-01-01 | IMPLEMENTED | Redesigned the protected admin shell with Dashboard, Products/List, Products/Add, Categories/List, Categories/Add, Orders, Users, and Inventory navigation. Added dashboard totals/chart and a protected users list/status API. |
| 2027-01-01 | IMPLEMENTED | Refined the admin visual system with a professional dark sidebar, expandable Products/Categories subnavigation, Clients terminology and route, dark/light theme persistence, richer dashboard KPI cards and charts, and recent-order activity. |
| 2027-01-01 | IMPLEMENTED | Split management navigation into list/add routes for products, categories, orders, and clients. Added working client and order creation forms, plus a screenshot-inspired professional top header and grouped content cards. |
| 2027-01-01 | IMPLEMENTED | Refactored the admin app to Tailwind CSS and split it into dedicated layout, UI, and feature components. Removed the top search header; unified category/product/client/order listings into responsive tables and rebuilt the add forms as focused cards. |
| 2027-01-01 | IMPLEMENTED | Refined the add forms and data-backed dashboard charts; added product variation creation and restored category/product/variation editing. Added an order detail route with immutable line-item snapshots. |
| 2027-01-01 | VERIFIED | Prisma validation/migration status, server/admin/store builds and tests, server/admin/store lint, API authorization/business-rule checks, responsive browser smoke checks, keyboard navigation, and `git diff --check` passed. The standard server test shortcut's Prisma generation was blocked by the root-owned generated file; equivalent typechecks and integration tests passed directly. No publish or deployment was performed. |
