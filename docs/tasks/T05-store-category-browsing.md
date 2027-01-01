# T05 — Add store category browsing and filtering

| Field | Value |
| --- | --- |
| ID | T05 |
| Status | VERIFIED |
| Type | Store and catalog API implementation |
| Depends on | T04 |

## What are we building?

Let customers browse the store catalog by choosing an active category. The
store loads category names from the public API rather than embedding them in
the frontend, and the API returns only available products assigned to the
selected category. Products may belong to multiple categories. The current
`Demo` categories are test data; real category names will be entered by the
owner through the admin dashboard when category management is available.

## Why are we building this? / Problem

The store catalog currently shows all available products without category
browsing. Although the server already exposes active categories, the product
API does not filter by category and the store does not use the category list.
Hard-coding category names in the store would prevent the catalog from
reflecting categories entered later through the admin dashboard.

## Working steps

1. Confirm T04 is `VERIFIED` and review the current product and category API
   contracts.
2. Extend `GET /api/catalog/products` with an optional category-slug filter,
   preserving the current unfiltered response when the filter is absent.
3. Apply the filter through product/category associations in the repository;
   preserve existing active-product, active-variation, and available-stock
   rules.
4. Update the typed store API client to load active categories and request
   products for the selected category.
5. Add an accessible category selector with an all-products option and
   display the selected category's products.
6. Handle category loading, errors, retries, and categories with no available
   products without hard-coded category names or client-side stock rules.
7. Use the existing seeded `Demo` categories for local testing; do not add
   real category names or category-management operations in this task.
8. Add focused API and frontend tests, update the API/store documentation, and
   verify keyboard and responsive behavior.

## Open questions

### Recommended defaults

- **How should customers choose a category?** **Recommended:** use a native
  single-choice selector with an “All products” option; it is keyboard
  accessible and fits the current catalog page.
- **How should the API represent a category with no available products?**
  **Recommended:** return an empty product list and show the empty state,
  keeping the active category selectable without inventing stock behavior.
- **What should happen for an unknown or inactive category slug?**
  **Recommended:** return an empty product list for a well-formed slug, while
  rejecting malformed query values with the API's standard validation error.

### Business questions for the owner

None. The owner confirmed on 2027-01-01 that products may belong to multiple
categories, and that real category names will be entered through the admin
dashboard. Category names remain configurable rather than fixed by this task.

## Scope

- Optional category filtering for the public products endpoint.
- Store category selector and filtered catalog state.
- Dynamic category loading from `GET /api/catalog/categories`.
- Focused API and frontend tests and directly related documentation.

## Out of scope

- Creating, editing, or deleting categories or product/category assignments.
- Building the admin dashboard or its category-management screens.
- Choosing fixed business category names or changing the product taxonomy.
- Changing product/variation availability, pricing, or stock rules.
- Multi-selecting categories in the store filter.
- Cart, checkout, payment, and order behavior.

## Acceptance criteria

- [x] The store loads active categories from the public categories endpoint;
      category names are not hard-coded in the frontend.
- [x] Customers can show all products or filter by one selected category.
- [x] A filtered response includes only active products associated with that
      active category and retains only their available active variations.
- [x] A product assigned to multiple categories appears in each matching
      category result, at most once per result.
- [x] The unfiltered products endpoint preserves its current behavior.
- [x] Empty results, API failures, and retry behavior remain understandable
      and accessible.
- [x] Category selection works with a keyboard and at mobile widths.
- [x] Tests cover category filtering, multiple category membership,
      unavailable products, invalid query values, and frontend selection.
- [x] Local `Demo` categories work through the API; no category management or
      fixed production taxonomy is added.

## Dependencies

- T04 — build and verify the store product catalog page.

## Verification

- Run server typecheck, lint, build, and PostgreSQL integration tests.
- Run store typecheck, lint, frontend tests, and production build.
- Verify filtered and unfiltered API results against active category
  membership and existing stock rules.
- Verify category selection, empty/error states, keyboard use, and mobile
  layout in the browser.
- Run `git diff --check`.

### Implementation results

- Server `npm run test:db`, `npm run lint`, and `npm run build` passed; both
  PostgreSQL integration tests passed.
- Store `npm run typecheck`, `npm run lint`, `npm test` (5 tests), and
  `npm run build` passed.
- Browser verification confirmed the server-provided demo categories appear,
  keyboard selection filters the products, and the page has no horizontal
  overflow at 320px mobile and 1280px desktop CSS widths.
- API tests cover active/inactive/unknown categories, multiple assignments,
  unavailable products, malformed query values, and unchanged unfiltered
  results. `git diff --check` passed.

### Independent verification

- `cd server && npm run test:db && npm run lint && npm run build` passed; both
  PostgreSQL integration tests passed.
- `cd store && npm run typecheck && npm run lint && npm test && npm run build`
  passed; all 5 frontend tests passed.
- Browser verification exercised category selection by keyboard and confirmed
  no horizontal overflow at 320px mobile and 1280px desktop CSS widths.
- `git diff --check` passed. Verification also confirmed malformed slugs,
  including trailing whitespace, are rejected with HTTP 400.

## Status update log

| Date | Status | Update |
| --- | --- | --- |
| 2027-01-01 | TO DO | Planned dynamic store category browsing after T04. The owner confirmed multiple category membership and owner-managed category names; local `Demo` categories are for testing only. |
| 2027-01-01 | IN PROGRESS | T04 is VERIFIED. Beginning the public category filter, dynamic store selector, and focused API/frontend tests. |
| 2027-01-01 | IMPLEMENTED | Added optional category filtering to the public products endpoint, dynamic accessible category selection, empty/error/retry states, focused API and frontend tests, and updated product/API documentation. Server and store checks passed; browser checks confirmed keyboard filtering and responsive layout. |
| 2027-01-01 | VERIFIED | Independently reran server and store checks; both PostgreSQL tests and all 5 frontend tests passed. Browser checks confirmed keyboard filtering and no overflow at 320px and 1280px CSS widths. `git diff --check` passed. |
