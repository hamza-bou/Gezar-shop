# Product and operations specification

This document describes the customer and shop-management behavior Gezar is
intended to support. Items are marked **Agreed**, **Proposed**, or **Open**;
only agreed items are requirements.

## Product and catalog

### Agreed

- Gezar sells meat.
- Meat is sold by weight in whole kilograms only.
- An order quantity must be a positive whole number of kilograms: `1 kg` and
  `2 kg` are valid; `1.25 kg` is not.
- Product and order prices are denominated in Moroccan dirhams (`MAD`).
- The catalog has categories and products can have selectable variations.
- `Kefta` and `Cotlit` are products representing preparations/cuts.
- `Ghenmi`, `Bekri`, and `Me3zi` are meat-type variations, not categories.
- The six combinations (`Kefta` or `Cotlit` with `Ghenmi`, `Bekri`, or
  `Me3zi`) are sellable when available. Each combination has independent
  stock.
- The store presents one product card per preparation and lets the customer
  choose its meat-type variation. Unavailable combinations are hidden.
- The store hides a product card entirely when none of its variations is
  available.
- Physical stock is measured in kilograms at `NUMERIC(12, 3)` precision.
  Customer order quantities remain positive whole kilograms.

### Agreed catalog model

- A **product** is the catalog entry shown to customers.
- A **variation** is a sellable meat-type option under a product.
- The initial products are `Kefta` and `Cotlit`; the variation names are
  `Ghenmi`, `Bekri`, and `Me3zi`.
- The six product/variation combinations are separate sellable items. A
  combination can be made unavailable without changing the availability or
  stock of another combination.
- Stock is stored independently for each sellable product/variation
  combination, not as one shared quantity for a category or product.
- A product may belong to multiple categories. Category names are
  owner-managed through the admin dashboard and are not hard-coded in the
  store; local seeded `Demo` categories are test data only.

### Proposed product behavior

- Each sellable variation has a price per kilogram.
- The customer selects a variation and a whole-kilogram quantity. The order line
  total is calculated from the requested weight and the server-side price per
  kilogram.

### Open decisions

- How a product without customer-selectable options is represented.
- Maximum quantity per order line.
- Price decimal scale and rounding rules.
- The category taxonomy and category names to be entered through the admin
  dashboard.
- Product images, descriptions, labels, and additional availability rules
  beyond hiding unavailable combinations.

## Store experience

### Agreed direction

The store is the customer-facing application. It will let customers discover
meat products and place orders.

**Agreed catalog presentation:** show one card for each preparation (`Kefta`,
`Cotlit`), allow selection of a meat-type variation (`Ghenmi`, `Bekri`,
`Me3zi`), hide unavailable combinations, and hide a product card when all its
variations are unavailable.

The store catalog lets customers filter available products by one active
category or view all products. Category names are loaded from the server and
are not hard-coded in the store.

### Public catalog API

`GET /api/catalog/products` is a public, read-only endpoint for the store. It
returns active products with active variations whose independent available
stock (`on_hand_kg - reserved_kg`) is at least 1 kg. A product with no such
variations is omitted. Each variation's MAD `pricePerKg` is serialized as a
decimal string to preserve precision. The optional `category` query filters
results to products assigned to the matching active category; products with
multiple category assignments can appear in each matching result. A
well-formed unknown or inactive category returns an empty product list. Blank,
malformed, or repeated category query values return HTTP 400 with
`INVALID_QUERY`; accepted slugs use lowercase letters and digits separated by
single hyphens.

`GET /api/catalog/categories` is a public, read-only endpoint that lists active
category IDs, names, and slugs. It does not define category taxonomy.

The store catalog route `/` consumes the products endpoint, shows one card per
returned product, and lets the customer select one of its returned variations.
It displays the selected price per kilogram without performing stock
calculations in the client. It also loads active categories dynamically and
lets the customer select one category or all products; category filtering is
performed by the server.

An unhandled server error returns HTTP 500 with a generic JSON error envelope;
the underlying error is logged server-side and is not exposed to the client.

### Proposed capabilities

- See a variation's price per kilogram and select a whole-kilogram quantity.
- See the calculated line price before submitting an order.
- Review order contents and order status.
- Sign in through the shared authentication API.

### Open decisions

- Cart persistence, checkout details, delivery address/details, payment
  provider, and customer order history.
- Whether guest checkout is supported.

## Admin experience

### Agreed direction

The admin application manages the store. Administrators need to manage
products/catalog, stock, orders, and shop statistics.

### Proposed capabilities

- Create and update products, categories, and variations.
- Adjust stock quantities in kilograms.
- View stock independently for each sellable item/variation; category-level
  stock views, if needed, are summaries of their members.
- Manage stock separately for each available combination of preparation and
  meat type.
- View and manage orders through their lifecycle.
- View operational statistics, such as sales totals, order counts, and stock
  levels.

### T07 implementation direction

The first protected admin management surface supports category
create/update/activation, product and variation create/update/activation,
category assignments, independent stock adjustments with audit history, order
listing/detail, and the agreed lifecycle transitions. Records are
deactivated rather than hard-deleted. Stock movement records are append-only.

### Open decisions

- Which actors may perform each order transition.
- How stock adjustments are audited and when stock is reserved or deducted.
- Definitions and filters for statistics, including date range, refunds,
  cancelled orders, and low-stock thresholds.

## Order lifecycle

### Agreed states and transitions

```text
NEW -> PREPARED -> CANCELLED
                 -> OUT_FOR_DELIVERY -> DELIVERED
```

- A new order moves to `PREPARED`.
- A prepared order can either be cancelled or sent out for delivery.
- An order that is out for delivery moves to `DELIVERED`.
- `CANCELLED` and `DELIVERED` are terminal states; no further transitions are
  currently defined.
- The server validates each transition. The admin manages order progression.

### Open decisions

- Which actors may cancel or advance an order, and whether customers can
  request cancellation.
- What stock and payment/refund actions occur when an order is cancelled.
- Whether failed delivery, return, or re-delivery states are needed.

## Server-side business rules

**Agreed:** the server is the authority for business rules used by both the
store and admin. Clients must not be trusted to enforce them.

**Agreed rule:**

- A requested order quantity must be a positive integer number of kilograms.
  Fractional-kilogram order quantities are rejected.
- Order states may only follow the agreed lifecycle above.

**Proposed minimum rules:**

1. Prices are read and calculated by the server; clients cannot choose the
   price sent to an order.
2. The server checks product/variation availability and stock when accepting
   an order.
3. An order line records the selected variation, requested whole-kilogram
   quantity, price per kilogram, and resulting line total at the time of
   purchase.
4. Stock-changing operations and order transitions are authorized by the
   server and performed consistently with the order.

**Open:** stock reservation/deduction timing, price rounding, and
cancellation/refund effects.

## Initial acceptance criteria

- A customer can distinguish product, variation, price per kilogram, and
  requested weight.
- Whole-kilogram quantities such as `1 kg` and `2 kg` are accepted; fractional
  quantities such as `1.25 kg` are rejected.
- The server rejects invalid weights and unavailable or insufficient stock.
- Order transitions follow `NEW -> PREPARED -> CANCELLED` or
  `NEW -> PREPARED -> OUT_FOR_DELIVERY -> DELIVERED`; cancelled and delivered
  orders cannot transition further.
- Adjusting one sellable item's stock does not change another item's stock;
  category totals, if shown, are derived summaries.
- Admin-only product, stock, order, and statistics operations are denied to
  customer accounts by the server.
- Business-rule tests cover accepted and rejected order weights, prices, and
  stock conditions once those rules are finalized.
