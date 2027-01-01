import type {
  CatalogCategory,
  CatalogProduct,
  CatalogVariant,
} from "../types";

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

function isCatalogCategory(value: unknown): value is CatalogCategory {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["slug"] === "string"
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

function isCategoriesResponse(
  value: unknown,
): value is { categories: CatalogCategory[] } {
  return (
    isRecord(value) &&
    Array.isArray(value["categories"]) &&
    value["categories"].every(isCatalogCategory)
  );
}

export async function fetchCatalogCategories(
  signal: AbortSignal,
): Promise<CatalogCategory[]> {
  const response = await fetch("/api/catalog/categories", { signal });
  if (!response.ok) {
    throw new Error(`Categories request failed with status ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!isCategoriesResponse(payload)) {
    throw new Error("Categories response has an invalid shape");
  }

  return payload.categories;
}

export async function fetchCatalogProducts(
  signal: AbortSignal,
  categorySlug?: string,
): Promise<CatalogProduct[]> {
  const query = categorySlug
    ? `?category=${encodeURIComponent(categorySlug)}`
    : "";
  const response = await fetch(`/api/catalog/products${query}`, { signal });
  if (!response.ok) {
    throw new Error(`Catalog request failed with status ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!isCatalogResponse(payload)) {
    throw new Error("Catalog response has an invalid shape");
  }

  return payload.products;
}
