import type { CatalogProduct, CatalogVariant } from "../types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCatalogVariant(value: unknown): value is CatalogVariant {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["pricePerKg"] === "string" &&
    /^\d+\.\d{2}$/.test(value["pricePerKg"])
  );
}

function isCatalogProduct(value: unknown): value is CatalogProduct {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    (typeof value["description"] === "string" ||
      value["description"] === null) &&
    Array.isArray(value["variants"]) &&
    value["variants"].length > 0 &&
    value["variants"].every(isCatalogVariant)
  );
}

function isCatalogResponse(
  value: unknown,
): value is { products: CatalogProduct[] } {
  return (
    isRecord(value) &&
    Array.isArray(value["products"]) &&
    value["products"].every(isCatalogProduct)
  );
}

export async function fetchCatalogProducts(
  signal: AbortSignal,
): Promise<CatalogProduct[]> {
  const response = await fetch("/api/catalog/products", { signal });
  if (!response.ok) {
    throw new Error(`Catalog request failed with status ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!isCatalogResponse(payload)) {
    throw new Error("Catalog response has an invalid shape");
  }

  return payload.products;
}
