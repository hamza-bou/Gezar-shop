import { Prisma } from "../generated/prisma/client.ts";
import bcrypt from "bcrypt";
import * as repository from "./admin.repository.ts";
import type {
  CategoryInput,
  CreateOrderInput,
  ProductInput,
  StockAdjustInput,
  TransitionInput,
  VariantInput,
} from "./admin.validation.ts";

export function decimalString(value: Prisma.Decimal): string {
  return value.toFixed(3).replace(/\.?0+$/, "");
}

export async function getCategories() {
  return { categories: await repository.listCategories() };
}

export async function getUsers() {
  return { users: await repository.listUsers() };
}

export async function updateUserStatus(id: string, isActive: boolean) {
  const user = await repository.updateUserStatus(id, isActive);
  return { user };
}

export async function createClient(email: string, password: string) {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await repository.createClient(email.trim().toLowerCase(), passwordHash);
  return { user };
}

export async function createCategory(input: CategoryInput) {
  const category = await repository.createCategory(input);
  return { category };
}

export async function updateCategory(id: string, input: CategoryInput) {
  const category = await repository.updateCategory(id, input);
  return { category };
}

export async function getCatalog() {
  const products = await repository.listCatalog();
  return {
    products: products.map((product) => ({
      ...product,
      categories: product.categories.map(({ category }) => category),
      variants: product.variants.map((variant) => ({
        ...variant,
        pricePerKg: variant.pricePerKg.toFixed(2),
        inventory: variant.inventory
          ? {
              onHandKg: variant.inventory.onHandKg.toFixed(3),
              reservedKg: variant.inventory.reservedKg.toFixed(3),
              updatedAt: variant.inventory.updatedAt,
            }
          : null,
      })),
    })),
  };
}

export async function createProduct(input: ProductInput) {
  const product = await repository.createProduct(input);
  return { product };
}

export async function updateProduct(id: string, input: ProductInput) {
  const product = await repository.updateProduct(id, input);
  return { product };
}

export async function createVariant(productId: string, input: VariantInput) {
  const variant = await repository.createVariant(productId, input);
  return {
    variant: {
      ...variant,
      pricePerKg: variant.pricePerKg.toFixed(2),
    },
  };
}

export async function updateVariant(id: string, input: VariantInput) {
  const variant = await repository.updateVariant(id, input);
  return {
    variant: {
      ...variant,
      pricePerKg: variant.pricePerKg.toFixed(2),
    },
  };
}

export async function getStock() {
  const variants = await repository.listStock();
  return {
    stock: variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      isActive: variant.isActive,
      product: variant.product,
      inventory: variant.inventory
        ? {
            onHandKg: variant.inventory.onHandKg.toFixed(3),
            reservedKg: variant.inventory.reservedKg.toFixed(3),
            availableKg:
              variant.inventory.onHandKg
                .minus(variant.inventory.reservedKg)
                .toFixed(3),
            updatedAt: variant.inventory.updatedAt,
          }
        : null,
    })),
  };
}

export type StockAdjustResult =
  | { kind: "adjusted"; stock: { onHandKg: string; reservedKg: string } }
  | { kind: "not-found" }
  | { kind: "invalid-stock" };

export async function adjustStock(
  variantId: string,
  actorId: string,
  input: StockAdjustInput,
): Promise<StockAdjustResult> {
  const stock = await repository.adjustStock(variantId, actorId, input);
  if (stock === null) {
    const exists = await repository.listStock();
    return exists.some((variant) => variant.id === variantId)
      ? { kind: "invalid-stock" }
      : { kind: "not-found" };
  }
  return {
    kind: "adjusted",
    stock: {
      onHandKg: stock.onHandKg.toFixed(3),
      reservedKg: stock.reservedKg.toFixed(3),
    },
  };
}

export async function getStockMovements(variantId?: string) {
  const movements = await repository.listStockMovements(variantId);
  return {
    movements: movements.map((movement) => ({
      ...movement,
      deltaOnHandKg: movement.deltaOnHandKg.toFixed(3),
      deltaReservedKg: movement.deltaReservedKg.toFixed(3),
      onHandAfterKg: movement.onHandAfterKg.toFixed(3),
      reservedAfterKg: movement.reservedAfterKg.toFixed(3),
    })),
  };
}

export type CreateOrderResult =
  | { kind: "created"; order: Awaited<ReturnType<typeof repository.createOrder>> }
  | { kind: "invalid-order" };

export async function createOrder(
  input: CreateOrderInput,
  actorId: string,
): Promise<CreateOrderResult> {
  const order = await repository.createOrder(input, actorId);
  if (!order) return { kind: "invalid-order" };
  return { kind: "created", order };
}

export async function getOrders() {
  const orders = await repository.listOrders();
  return {
    orders: orders.map((order) => ({
      ...order,
      totalAmount: order.totalAmount.toFixed(2),
      items: order.items.map((item) => ({
        ...item,
        unitPricePerKg: item.unitPricePerKg.toFixed(2),
        lineTotal: item.lineTotal.toFixed(2),
      })),
    })),
  };
}

export async function getOrder(id: string) {
  const order = await repository.getOrder(id);
  if (!order) return null;
  return {
    ...order,
    totalAmount: order.totalAmount.toFixed(2),
    items: order.items.map((item) => ({
      ...item,
      unitPricePerKg: item.unitPricePerKg.toFixed(2),
      lineTotal: item.lineTotal.toFixed(2),
    })),
  };
}

export async function transitionOrder(
  id: string,
  input: TransitionInput,
  actorId: string,
) {
  return repository.transitionOrder(id, input.status, actorId);
}
