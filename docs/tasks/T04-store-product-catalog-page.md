# T04 — Build the store product catalog page

| Field | Value |
| --- | --- |
| ID | T04 |
| Status | VERIFIED |
| Type | Store frontend implementation |
| Depends on | T03 |

## What are we building?

A responsive customer-facing catalog page in `store/` that loads products from
the public catalog API and presents one product card per preparation with a
selector for its available meat-type variations. The page displays the
selected variation's MAD price per kilogram. This task does not add cart,
checkout, category browsing, or order submission.

## Why are we building this? / Problem

The store is still a starter screen, so customers cannot see the products,
available variations, or current prices already exposed by the server. A
catalog page connects the storefront to the server's source of truth and
implements the agreed product-card and variation-selection experience without
duplicating stock or pricing rules in the browser.

## Working steps

1. Wait until T03 is `VERIFIED`; confirm the response contract for
   `GET /api/catalog/products`.
2. Add the agreed React Router route and organize the page as a route-level
   container with focused, reusable catalog components.
3. Add a typed catalog API client that requests `/api/catalog/products`
   through a Vite development proxy to the server; do not hardcode product or
   stock data in the UI.
4. Render one card per returned product and an accessible variation selector
   for that product's returned available variations.
5. Show the selected variation's price per kilogram in MAD, preserving the
   API's decimal-string precision and avoiding client-side stock calculations.
6. Implement loading, request-error with retry, and empty-catalog states.
7. Keep page state local; do not add a global state library or category
   controls while category taxonomy remains open.
8. Add focused frontend tests, verify keyboard/accessibility basics and
   responsive layouts, and update the directly related store/API documentation.

## Open questions

### Recommended defaults

- **How should the store reach the API during development?**
  **Recommended:** use relative `/api` requests with a Vite dev-server proxy
  to the backend. This avoids browser CORS configuration and keeps API
  transport details out of catalog components.
- **Which state/data library should the catalog use?**
  **Recommended:** native `fetch` with route-local React state; one read-only
  catalog page does not justify adding a global store or data-fetching
  dependency.
- **How should product imagery be handled?** **Recommended:** use a
  text-first card with the current product name and description. The schema
  has no image field, so do not invent URLs or use unrelated stock images.

### Business questions for the owner

None for T04. The product card, available-variation filtering, and sold-out
product behavior are already agreed. Category taxonomy remains open and is
intentionally not presented as customer-facing navigation in this task.

## Scope

- Responsive catalog page and route in `store/`.
- Typed request and response handling for `GET /api/catalog/products`.
- Product cards, available variation selection, and price-per-kilogram display.
- Loading, error/retry, and empty states.
- Focused UI tests and related documentation.

## Out of scope

- Product, variation, category, or stock management.
- Category browsing or filtering until category taxonomy is confirmed.
- Cart state, quantity selection, checkout, payment, and order creation.
- Authentication and customer account screens.
- Admin frontend.
- Product imagery or other catalog fields not present in the API.

## Acceptance criteria

- [x] T03 is `VERIFIED` before implementation begins.
- [x] The store has a React Router catalog route and uses the public API rather
      than embedded product fixtures.
- [x] Each API product renders as one card with a selector containing only
      the available variations returned by the server.
- [x] Selecting a variation updates the displayed MAD price per kilogram
      without converting the decimal string to a floating-point number.
- [x] Loading, empty, request-error, and retry states are usable and
      understandable.
- [x] The page is keyboard accessible and remains usable at mobile widths.
- [x] No category navigation, client-side stock policy, cart, or order behavior
      is added.

## Dependencies

- T03 — build the public store catalog API. Implementation is gated on T03
  reaching `VERIFIED`.

## Verification

- Run the store's `npm run typecheck`, `npm run lint`, and `npm run build`.
- Run focused tests for API success, empty results, request errors, and
  variation selection/price display.
- Review the page at desktop and mobile widths; verify keyboard operation and
  accessible labels for variation selection and retry.
- Run `git diff --check`.

### Verification results

- `npm run typecheck`, `npm run lint`, `npm test` (3 tests), and `npm run build`
  passed from `store/` during independent verification.
- Browser verification confirmed catalog data loads through the Vite proxy,
  changing the variation updates its price, and keyboard selection works.
- At 1280px desktop and 320px mobile CSS widths, the page had no horizontal
  overflow. Loading, empty, and retry/error states are covered by the tests.
- `docker compose config --quiet` and `git diff --check` passed.

## Status update log

| Date | Status | Update |
| --- | --- | --- |
| 2026-12-31 | TO DO | Planned the customer storefront catalog page after the public catalog API. Implementation waits for T03 verification. |
| 2026-12-31 | IN PROGRESS | T03 is VERIFIED. Starting the responsive store catalog route, public API integration, and focused UI checks. |
| 2026-12-31 | IMPLEMENTED | Added a React Router catalog page, typed API client and Vite proxy, responsive product cards, accessible variation selection, exact price display, loading/error/retry/empty states, and UI tests. Store typecheck, lint, tests, build, browser desktop/mobile and keyboard checks, Compose config, and diff checks passed. |
| 2026-12-31 | VERIFIED | Independently reran typecheck, lint, all 3 UI tests, build, Compose config, and diff checks; browser-verified API data, keyboard variation selection and price update, and no horizontal overflow at 320px mobile and 1280px desktop CSS widths. |
