import { prisma } from "../db/prisma.ts";
import { Prisma } from "../generated/prisma/client.ts";
import type {
  CategoryInput,
  CreateOrderInput,
  ProductInput,
  StockAdjustInput,
  VariantInput,
} from "./admin.validation.ts";

export function listCategories() {
  return prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true, isActive: true },
  });
}

export function listUsers() {
  return prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export function updateUserStatus(id: string, isActive: boolean) {
  return prisma.user.update({
    where: { id },
    data: { isActive },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export function createClient(email: string, passwordHash: string) {
  return prisma.user.create({
    data: {
      email,
      passwordHash,
      role: "customer",
      isActive: true,
    },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export function createCategory(input: CategoryInput) {
  return prisma.category.create({
    data: { name: input.name, slug: input.slug, isActive: input.isActive ?? true },
  });
}

export function updateCategory(id: string, input: CategoryInput) {
  return prisma.category.update({
    where: { id },
    data: {
      name: input.name,
      slug: input.slug,
      ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
    },
  });
}

export function listCatalog() {
  return prisma.product.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      isActive: true,
      categories: {
        select: {
          category: {
            select: { id: true, name: true, slug: true, isActive: true },
          },
        },
      },
      variants: {
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          pricePerKg: true,
          isActive: true,
          inventory: {
            select: { onHandKg: true, reservedKg: true, updatedAt: true },
          },
        },
      },
    },
  });
}

export async function createProduct(input: ProductInput) {
  return prisma.$transaction(async (transaction) => {
    const product = await transaction.product.create({
      data: {
        name: input.name,
        description: input.description,
        isActive: input.isActive ?? true,
      },
    });

    if (input.categoryIds?.length) {
      await transaction.productCategory.createMany({
        data: input.categoryIds.map((categoryId) => ({
          productId: product.id,
          categoryId,
        })),
      });
    }

    return product;
  });
}

export async function updateProduct(id: string, input: ProductInput) {
  return prisma.$transaction(async (transaction) => {
    const product = await transaction.product.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description,
        ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
      },
    });

    if (input.categoryIds !== undefined) {
      await transaction.productCategory.deleteMany({
        where: { productId: id },
      });
      if (input.categoryIds.length) {
        await transaction.productCategory.createMany({
          data: input.categoryIds.map((categoryId) => ({
            productId: id,
            categoryId,
          })),
        });
      }
    }

    return product;
  });
}

export async function createVariant(productId: string, input: VariantInput) {
  return prisma.$transaction(async (transaction) => {
    const variant = await transaction.productVariant.create({
      data: {
        productId,
        name: input.name,
        pricePerKg: input.pricePerKg,
        isActive: input.isActive ?? true,
      },
    });
    await transaction.inventoryStock.create({
      data: {
        productVariantId: variant.id,
        onHandKg: 0,
        reservedKg: 0,
      },
    });
    return variant;
  });
}

export function updateVariant(id: string, input: VariantInput) {
  return prisma.productVariant.update({
    where: { id },
    data: {
      name: input.name,
      pricePerKg: input.pricePerKg,
      ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
    },
  });
}

export function listStock() {
  return prisma.productVariant.findMany({
    orderBy: [{ product: { name: "asc" } }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      isActive: true,
      product: { select: { id: true, name: true, isActive: true } },
      inventory: {
        select: {
          onHandKg: true,
          reservedKg: true,
          updatedAt: true,
        },
      },
    },
  });
}

export function adjustStock(
  variantId: string,
  actorId: string,
  input: StockAdjustInput,
) {
  return prisma.$transaction(async (transaction) => {
    const stock = await transaction.inventoryStock.findUnique({
      where: { productVariantId: variantId },
    });
    if (!stock) {
      return null;
    }

    const onHandKg = stock.onHandKg.plus(input.onHandDeltaKg);
    const reservedKg = stock.reservedKg.plus(input.reservedDeltaKg);
    if (onHandKg.lessThan(0) || reservedKg.lessThan(0) || reservedKg.greaterThan(onHandKg)) {
      return null;
    }

    await transaction.inventoryStock.update({
      where: { productVariantId: variantId },
      data: { onHandKg, reservedKg },
    });
    await transaction.stockMovement.create({
      data: {
        variantId,
        actorId,
        deltaOnHandKg: input.onHandDeltaKg,
        deltaReservedKg: input.reservedDeltaKg,
        reason: input.reason,
        onHandAfterKg: onHandKg,
        reservedAfterKg: reservedKg,
      },
    });

    return { onHandKg, reservedKg };
  });
}

export function listStockMovements(variantId?: string) {
  return prisma.stockMovement.findMany({
    ...(variantId ? { where: { variantId } } : {}),
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      variantId: true,
      reason: true,
      deltaOnHandKg: true,
      deltaReservedKg: true,
      onHandAfterKg: true,
      reservedAfterKg: true,
      createdAt: true,
      actor: { select: { id: true, email: true } },
      variant: {
        select: {
          id: true,
          name: true,
          product: { select: { id: true, name: true } },
        },
      },
    },
  });
}

export async function createOrder(input: CreateOrderInput, actorId: string) {
  return prisma.$transaction(async (transaction) => {
    const orderItems: Array<{
      productVariantId: string;
      productNameSnapshot: string;
      variantNameSnapshot: string;
      quantityKg: number;
      unitPricePerKg: Prisma.Decimal;
      lineTotal: Prisma.Decimal;
    }> = [];
    const seenVariantIds = new Set<string>();

    for (const item of input.items) {
      if (seenVariantIds.has(item.productVariantId)) {
        return null;
      }
      seenVariantIds.add(item.productVariantId);
      const variant = await transaction.productVariant.findUnique({
        where: { id: item.productVariantId },
        select: {
          id: true,
          name: true,
          pricePerKg: true,
          isActive: true,
          product: { select: { name: true, isActive: true } },
          inventory: { select: { onHandKg: true, reservedKg: true } },
        },
      });
      if (
        !variant ||
        !variant.isActive ||
        !variant.product.isActive ||
        !variant.inventory
      ) {
        return null;
      }
      if (!Number.isInteger(item.quantityKg) || item.quantityKg <= 0) return null;
      const availableKg = variant.inventory.onHandKg.minus(
        variant.inventory.reservedKg,
      );
      if (availableKg.lessThan(item.quantityKg)) return null;

      const unitPrice = variant.pricePerKg;
      const lineTotal = unitPrice.times(item.quantityKg);
      orderItems.push({
        productVariantId: variant.id,
        productNameSnapshot: variant.product.name,
        variantNameSnapshot: variant.name,
        quantityKg: item.quantityKg,
        unitPricePerKg: unitPrice,
        lineTotal,
      });
    }

    const totalAmount = orderItems.reduce(
      (total, item) => total.plus(item.lineTotal),
      new Prisma.Decimal(0),
    );

    const order = await transaction.order.create({
      data: {
        status: "NEW",
        currencyCode: "MAD",
        totalAmount,
        items: { create: orderItems },
      },
    });

    for (const item of orderItems) {
      const stock = await transaction.inventoryStock.findUniqueOrThrow({
        where: { productVariantId: item.productVariantId },
      });
      const reservedKg = stock.reservedKg.plus(item.quantityKg);
      await transaction.inventoryStock.update({
        where: { productVariantId: item.productVariantId },
        data: { reservedKg },
      });
      await transaction.stockMovement.create({
        data: {
          variantId: item.productVariantId,
          actorId,
          deltaOnHandKg: 0,
          deltaReservedKg: item.quantityKg,
          reason: `Order ${order.id} reserved stock`,
          onHandAfterKg: stock.onHandKg,
          reservedAfterKg: reservedKg,
        },
      });
    }

    return order;
  });
}

export function listOrders() {
  return prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      currencyCode: true,
      totalAmount: true,
      createdAt: true,
      updatedAt: true,
      items: {
        select: {
          id: true,
          productNameSnapshot: true,
          variantNameSnapshot: true,
          quantityKg: true,
          unitPricePerKg: true,
          lineTotal: true,
        },
      },
    },
  });
}

export function getOrder(id: string) {
  return prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      currencyCode: true,
      totalAmount: true,
      createdAt: true,
      updatedAt: true,
      items: {
        select: {
          id: true,
          productVariantId: true,
          productNameSnapshot: true,
          variantNameSnapshot: true,
          quantityKg: true,
          unitPricePerKg: true,
          lineTotal: true,
        },
      },
    },
  });
}

export async function transitionOrder(
  id: string,
  status: "PREPARED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED",
  actorId: string,
) {
  return prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        items: {
          select: {
            productVariantId: true,
            quantityKg: true,
          },
        },
      },
    });
    if (!order) return { kind: "not-found" as const };

    const allowed =
      (order.status === "NEW" && status === "PREPARED") ||
      (order.status === "PREPARED" &&
        (status === "CANCELLED" || status === "OUT_FOR_DELIVERY")) ||
      (order.status === "OUT_FOR_DELIVERY" && status === "DELIVERED");
    if (!allowed) return { kind: "invalid-transition" as const };

    if (status === "DELIVERED" || status === "CANCELLED") {
      for (const item of order.items) {
        const stock = await transaction.inventoryStock.findUniqueOrThrow({
          where: { productVariantId: item.productVariantId },
        });
        const deltaReservedKg = new Prisma.Decimal(-item.quantityKg);
        const reservedKg = stock.reservedKg.plus(deltaReservedKg);
        if (reservedKg.lessThan(0)) {
          return { kind: "invalid-transition" as const };
        }

        let onHandKg = stock.onHandKg;
        let deltaOnHandKg = new Prisma.Decimal(0);
        if (status === "DELIVERED") {
          deltaOnHandKg = new Prisma.Decimal(-item.quantityKg);
          onHandKg = onHandKg.plus(deltaOnHandKg);
          if (onHandKg.lessThan(0)) {
            return { kind: "insufficient-stock" as const };
          }
        }

        await transaction.inventoryStock.update({
          where: { productVariantId: item.productVariantId },
          data: { onHandKg, reservedKg },
        });
        await transaction.stockMovement.create({
          data: {
            variantId: item.productVariantId,
            actorId,
            deltaOnHandKg,
            deltaReservedKg,
            reason:
              status === "DELIVERED"
                ? `Order ${order.id} delivered`
                : `Order ${order.id} cancelled`,
            onHandAfterKg: onHandKg,
            reservedAfterKg: reservedKg,
          },
        });
      }
    }

    const updated = await transaction.order.update({
      where: { id },
      data: { status },
    });
    return { kind: "updated" as const, order: updated };
  });
}
