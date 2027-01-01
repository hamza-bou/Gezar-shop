import { Prisma } from "../generated/prisma/client.ts";

export type CategoryInput = {
  name: string;
  slug: string;
  isActive?: boolean;
};

export type ProductInput = {
  name: string;
  description: string | null;
  isActive?: boolean;
  categoryIds?: string[];
};

export type VariantInput = {
  name: string;
  pricePerKg: string;
  isActive?: boolean;
};

export type StockAdjustInput = {
  onHandDeltaKg: Prisma.Decimal;
  reservedDeltaKg: Prisma.Decimal;
  reason: string;
};

export type OrderItemInput = {
  productVariantId: string;
  quantityKg: number;
};

export type CreateOrderInput = {
  items: OrderItemInput[];
};

export type TransitionInput = {
  status: "PREPARED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseCategoryInput(value: unknown): CategoryInput | null {
  if (!isRecord(value)) return null;
  const name = value["name"];
  const slug = value["slug"];
  if (
    typeof name !== "string" ||
    name.trim().length === 0 ||
    name.length > 120 ||
    typeof slug !== "string" ||
    !slugPattern.test(slug)
  ) {
    return null;
  }

  const isActive =
    value["isActive"] === undefined ? undefined : value["isActive"];
  if (isActive !== undefined && typeof isActive !== "boolean") return null;

  return { name: name.trim(), slug, ...(isActive === undefined ? {} : { isActive }) };
}

export function parseProductInput(value: unknown): ProductInput | null {
  if (!isRecord(value)) return null;
  const name = value["name"];
  const description = value["description"];
  if (
    typeof name !== "string" ||
    name.trim().length === 0 ||
    name.length > 120 ||
    (description !== null &&
      (typeof description !== "string" || description.length > 2000))
  ) {
    return null;
  }

  const isActive =
    value["isActive"] === undefined ? undefined : value["isActive"];
  if (isActive !== undefined && typeof isActive !== "boolean") return null;

  const categoryIds = value["categoryIds"];
  if (
    categoryIds !== undefined &&
    (!Array.isArray(categoryIds) ||
      !categoryIds.every(isUuid) ||
      new Set(categoryIds).size !== categoryIds.length)
  ) {
    return null;
  }

  return {
    name: name.trim(),
    description: description as string | null,
    ...(isActive === undefined ? {} : { isActive }),
    ...(categoryIds === undefined ? {} : { categoryIds }),
  };
}

export function parseVariantInput(value: unknown): VariantInput | null {
  if (!isRecord(value)) return null;
  const name = value["name"];
  const price = value["pricePerKg"];
  if (
    typeof name !== "string" ||
    name.trim().length === 0 ||
    name.length > 120 ||
    typeof price !== "string" ||
    !/^\d+(?:\.\d{1,2})?$/.test(price)
  ) {
    return null;
  }

  const isActive =
    value["isActive"] === undefined ? undefined : value["isActive"];
  if (isActive !== undefined && typeof isActive !== "boolean") return null;

  return {
    name: name.trim(),
    pricePerKg: price,
    ...(isActive === undefined ? {} : { isActive }),
  };
}

function parseDecimal(value: unknown): Prisma.Decimal | null {
  if (typeof value !== "string" || !/^-?\d+(?:\.\d{1,3})?$/.test(value)) {
    return null;
  }

  try {
    return new Prisma.Decimal(value);
  } catch {
    return null;
  }
}

export function parseStockAdjustInput(value: unknown): StockAdjustInput | null {
  if (!isRecord(value)) return null;
  const onHandDeltaKg = parseDecimal(value["onHandDeltaKg"]);
  const reservedDeltaKg = parseDecimal(value["reservedDeltaKg"]);
  const reason = value["reason"];

  if (
    !onHandDeltaKg ||
    !reservedDeltaKg ||
    typeof reason !== "string" ||
    reason.trim().length === 0 ||
    reason.length > 500 ||
    onHandDeltaKg.equals(0) && reservedDeltaKg.equals(0)
  ) {
    return null;
  }

  return {
    onHandDeltaKg,
    reservedDeltaKg,
    reason: reason.trim(),
  };
}

export function parseCreateOrderInput(value: unknown): CreateOrderInput | null {
  if (!isRecord(value) || !Array.isArray(value["items"]) || value["items"].length === 0) {
    return null;
  }

  const items: OrderItemInput[] = [];
  for (const item of value["items"]) {
    if (!isRecord(item)) return null;
    const productVariantId = item["productVariantId"];
    const quantityKg = item["quantityKg"];
    if (
      !isUuid(productVariantId) ||
      !Number.isInteger(quantityKg) ||
      (quantityKg as number) <= 0
    ) {
      return null;
    }
    items.push({ productVariantId, quantityKg: quantityKg as number });
  }

  return { items };
}

export function parseTransitionInput(value: unknown): TransitionInput | null {
  if (!isRecord(value)) return null;
  const status = value["status"];
  if (
    status !== "PREPARED" &&
    status !== "OUT_FOR_DELIVERY" &&
    status !== "DELIVERED" &&
    status !== "CANCELLED"
  ) {
    return null;
  }
  return { status };
}
