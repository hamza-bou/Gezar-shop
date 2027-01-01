-- CreateEnum
CREATE TYPE "order_status" AS ENUM ('NEW', 'PREPARED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED');

-- CreateTable
CREATE TABLE "stock_movements" (
    "id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "actor_id" UUID,
    "delta_on_hand_kg" DECIMAL(12,3) NOT NULL,
    "delta_reserved_kg" DECIMAL(12,3) NOT NULL,
    "reason" TEXT NOT NULL,
    "on_hand_after_kg" DECIMAL(12,3) NOT NULL,
    "reserved_after_kg" DECIMAL(12,3) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL,
    "customer_id" UUID,
    "status" "order_status" NOT NULL DEFAULT 'NEW',
    "currency_code" TEXT NOT NULL DEFAULT 'MAD',
    "total_amount" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "product_variant_id" UUID NOT NULL,
    "product_name_snapshot" TEXT NOT NULL,
    "variant_name_snapshot" TEXT NOT NULL,
    "quantity_kg" INTEGER NOT NULL,
    "unit_price_per_kg" DECIMAL(12,2) NOT NULL,
    "line_total" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stock_movements_variant_id_created_at_idx" ON "stock_movements"("variant_id", "created_at");

-- CreateIndex
CREATE INDEX "orders_status_created_at_idx" ON "orders"("status", "created_at");

-- CreateIndex
CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_variant_id_fkey" FOREIGN KEY ("product_variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Prisma ORM 7.10.1 cannot represent these PostgreSQL CHECK constraints in the schema.
ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_quantity_positive_whole_kg" CHECK ("quantity_kg" > 0),
  ADD CONSTRAINT "order_items_unit_price_nonnegative" CHECK ("unit_price_per_kg" >= 0),
  ADD CONSTRAINT "order_items_line_total_nonnegative" CHECK ("line_total" >= 0);

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_total_amount_nonnegative" CHECK ("total_amount" >= 0);

ALTER TABLE "stock_movements"
  ADD CONSTRAINT "stock_movements_on_hand_after_nonnegative" CHECK ("on_hand_after_kg" >= 0),
  ADD CONSTRAINT "stock_movements_reserved_after_nonnegative" CHECK ("reserved_after_kg" >= 0),
  ADD CONSTRAINT "stock_movements_reserved_not_above_on_hand" CHECK ("reserved_after_kg" <= "on_hand_after_kg");
