# Initial database model

The diagram below is a **proposed conceptual ERD**, based on the agreed
products, categories, variations, users, orders, and kilogram-based stock.
It is not a migration or a finalized schema.

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--|{ PRODUCT_VARIANTS : offers
    PRODUCT_VARIANTS ||--|| INVENTORY_STOCK : tracks
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : purchased_as
    PRODUCTS ||--o{ PRODUCT_CATEGORIES : classified_by
    CATEGORIES ||--o{ PRODUCT_CATEGORIES : contains

    USERS {
        uuid id PK
        text email UK
        text password_hash
        user_role role
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    PRODUCTS {
        uuid id PK
        text name "Kefta or Cotlit"
        text description
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    PRODUCT_VARIANTS {
        uuid id PK
        uuid product_id FK
        text name "Ghenmi, Bekri, or Me3zi"
        numeric price_per_kg
        boolean is_active
    }

    CATEGORIES {
        uuid id PK
        text name
        text slug UK
        boolean is_active
    }

    PRODUCT_CATEGORIES {
        uuid product_id PK, FK
        uuid category_id PK, FK
    }

    INVENTORY_STOCK {
        uuid product_variant_id PK, FK
        numeric on_hand_kg
        numeric reserved_kg
        timestamptz updated_at
    }

    ORDERS {
        uuid id PK
        uuid user_id FK
        order_status status
        text currency_code
        numeric total_amount
        timestamptz created_at
        timestamptz updated_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_variant_id FK
        text product_name_snapshot
        text variant_name_snapshot
        integer quantity_kg
        numeric unit_price_per_kg
        numeric line_total
    }
```

## Proposed constraints and invariants

- `users.email` is unique and normalized consistently before comparison.
- `users.role` contains only the approved roles: `customer` or `admin`.
- Money and measured stock use PostgreSQL `NUMERIC`, not floating-point types.
- Product prices, order line totals, and order totals use MAD, as agreed.
- `quantity_kg` is a positive integer number of kilograms; fractional-kilogram
  order quantities are rejected.
- `on_hand_kg` and `reserved_kg` are non-negative.
- Physical stock is measured in kilograms with `NUMERIC(12, 3)` precision;
  order quantities remain whole-kilogram integers.
- `reserved_kg` cannot be negative or greater than `on_hand_kg`.
- `available_kg` is calculated as `on_hand_kg - reserved_kg`.
- A variant belongs to one product; order items point to the exact variant
  purchased.
- Each product has at most one variant for each meat-type name
  (`UNIQUE(product_id, name)`).
- Order item snapshots preserve the product/variant names and price at order
  time, even if the catalog later changes.
- Order acceptance and stock reservation/update must be transactional so two
  concurrent orders cannot oversell the same stock.
- The server calculates line totals and order totals from database prices and
  validated quantities.

The price decimal scale, rounding policy, stock reservation timing, and
deletion/archival policy are **Open** decisions. The diagram intentionally
does not include payment, delivery-address details, or audit-history tables;
those data structures have not been specified yet.

## Order status values

The order lifecycle is **Agreed**:

```text
NEW -> PREPARED -> CANCELLED
                 -> OUT_FOR_DELIVERY -> DELIVERED
```

`CANCELLED` and `DELIVERED` are terminal states. The server must reject
transitions that do not follow this flow. The database enum or check-constraint
implementation has not been created.

## Entity notes

- **User:** a customer or an admin; an admin can access both frontends, while a
  customer can access only the store.
- **Product and variant:** `Kefta` and `Cotlit` are products; `Ghenmi`,
  `Bekri`, and `Me3zi` are meat-type variants. Their six product/variant
  combinations are the initial sellable items when available. A product
  without customer-selectable options still needs a representation decision.
- **Inventory stock:** tracked independently in kilograms per sellable
  product/variant combination, at `NUMERIC(12, 3)` precision. Categories and
  products do not share one stock balance. A category stock total, if shown,
  is an aggregate of its sellable items. The business decision does not map
  the meat-type variants to categories; category taxonomy remains open.
- Whether to split physical stock, reserved stock, and stock movements into
  separate records is still open.
- **Order and order item:** an order belongs to a user and contains one or more
  whole-kilogram-priced lines. Orders follow the lifecycle documented above;
  checkout behavior is defined later.
