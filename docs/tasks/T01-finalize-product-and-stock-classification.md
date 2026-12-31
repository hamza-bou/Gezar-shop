# T01 — Finalize product and stock classification

| Field | Value |
| --- | --- |
| ID | T01 |
| Status | VERIFIED |
| Type | Business and data-model decision |
| Depends on | None |

## What are we building?

A confirmed product taxonomy for Gezar's sellable meat items, including how
products, variations, and categories relate to each other, and which exact
sellable item owns an independent stock balance. Update the product
specification and ERD to reflect the decisions.

## Why are we building this? / Problem

The current documents list kefta, cotlit, ghenmi, bekri, and me3zi as examples,
but do not say whether each is a product, a variation, or a category. The
database model and admin screens depend on that distinction. If it is guessed
while implementing the schema, stock could be combined across different
sellable items or products could be presented inconsistently in the store.

## Working steps

1. Review the current [product specification](../product-and-operations.md)
   and [database model](../database-model.md).
2. Ask the owner the business questions below and record the answers as
   **Agreed** decisions.
3. Map each example item to the confirmed product, variation, and category
   structure.
4. Map the already-agreed independent-stock rule to each sellable item in that
   structure.
5. Define physical-stock precision separately from the already-agreed rule
   that order quantities are whole kilograms.
6. Update the product specification and ERD; leave unrelated decisions marked
   **Open**.
7. Check that the store, admin, inventory, and ERD descriptions agree.

## Decisions and remaining questions

### Decisions confirmed with the owner

- `Kefta` and `Cotlit` are products representing preparations/cuts.
- `Ghenmi`, `Bekri`, and `Me3zi` are meat-type variations, not categories.
- All six product/variation combinations are sellable when available, and
  each has independent stock.
- The store presents one product card per preparation, with a meat-type
  variation selector; unavailable combinations are hidden.
- Physical stock precision is `NUMERIC(12, 3)` kilograms. Order quantities
  remain whole kilograms.

### Remaining questions outside this task

- How to represent a product without customer-selectable options.
  **Recommendation:** give it a default variation so stock and order lines
  consistently reference a sellable item.
- Whether products may belong to multiple categories.
  **Recommendation:** allow multiple categories for browsing flexibility.
  Category taxonomy and multi-category behavior remain **Open** until agreed.

## Scope

- Resolve the product/category/variation mapping for the listed examples.
- Map the already-agreed independent stock ownership to the chosen catalog
  structure.
- Confirm stock measurement precision.
- Update the relevant product and data-model specifications.

## Out of scope

- Creating database tables or Prisma migrations.
- Choosing product prices, currency, or rounding policy.
- Implementing product, stock, or category APIs.
- Implementing store or admin screens.

## Acceptance criteria

- [x] Each listed example is explicitly classified as a product, variation,
      category, or combination.
- [x] Each example is mapped to a sellable item, and that item has its own
      stock balance; no stock is shared by a category.
- [x] Updating one sellable item's stock cannot change another item's stock;
      category totals, if shown, are derived summaries.
- [x] Physical-stock precision is documented separately from whole-kilogram
      order quantities.
- [x] The product specification and ERD agree, and any remaining uncertainty
      is marked **Open**.

## Dependencies

- None. This task resolves decisions needed by future schema and catalog work.

## Verification

- Review every acceptance criterion against the updated product specification
  and ERD.
- Confirm that no recommendation is marked **Agreed** without the owner's
  decision.
- Run `git diff --check`; no runtime tests are required for this decision task.

## Status update log

| Date | Status | Update |
| --- | --- | --- |
| 2026-12-31 | TO DO | Reworked the first task to use the project task template; business questions remain unanswered. |
| 2026-12-31 | IN PROGRESS | Owner confirmed Kefta and Cotlit as products/preparations, Ghenmi, Bekri, and Me3zi as meat-type variations, all six combinations as sellable when available, a variation selector per preparation card, and physical stock precision of NUMERIC(12, 3) kg. Updating the product specification and ERD. |
| 2026-12-31 | IMPLEMENTED | Updated the product specification and conceptual ERD with the confirmed taxonomy, independent stock per combination, and physical stock precision. Checked all acceptance criteria and ran documentation whitespace checks; runtime tests are not applicable. |
| 2026-12-31 | VERIFIED | Independently reviewed each acceptance criterion against the product specification and ERD; confirmed unresolved category/default-variation decisions remain Open. `git diff --check` and a trailing-whitespace scan passed. No runtime, frontend, or backend checks apply to this documentation-only task. |
