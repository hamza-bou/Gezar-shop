import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import type { Server } from "node:http";
import { Prisma } from "../src/generated/prisma/client.ts";
import { createApp } from "../src/app.ts";
import { prisma } from "../src/db/prisma.ts";

const nameSuffix = randomUUID();
const productIds: string[] = [];
const variantIds: string[] = [];
let server: Server | undefined;

interface CatalogVariant {
  id: string;
  name: string;
  pricePerKg: string;
}

interface CatalogProduct {
  id: string;
  name: string;
  description: string | null;
  variants: CatalogVariant[];
}

interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCatalogVariant(value: unknown): value is CatalogVariant {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["pricePerKg"] === "string"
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

function isCatalogCategory(value: unknown): value is CatalogCategory {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["slug"] === "string"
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

after(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => {
      server?.close((error) => (error ? reject(error) : resolve()));
    });
  }

  if (variantIds.length > 0) {
    await prisma.inventoryStock.deleteMany({
      where: { productVariantId: { in: variantIds } },
    });
    await prisma.productVariant.deleteMany({
      where: { id: { in: variantIds } },
    });
  }

  if (productIds.length > 0) {
    await prisma.product.deleteMany({
      where: { id: { in: productIds } },
    });
  }

  if (categoryIds.length > 0) {
    await prisma.category.deleteMany({
      where: { id: { in: categoryIds } },
    });
  }

  await prisma.$disconnect();
});

const categoryIds: string[] = [];

test("public catalog returns only active products with sellable variants", async () => {
  const availableProduct = await prisma.product.create({
    data: {
      name: `T03 available ${nameSuffix}`,
      description: "Available product description",
    },
  });
  productIds.push(availableProduct.id);

  const availableVariant = await prisma.productVariant.create({
    data: {
      productId: availableProduct.id,
      name: "Ghenmi",
      pricePerKg: new Prisma.Decimal("125.50"),
    },
  });
  variantIds.push(availableVariant.id);

  const almostAvailableVariant = await prisma.productVariant.create({
    data: {
      productId: availableProduct.id,
      name: "Bekri",
      pricePerKg: new Prisma.Decimal("140.00"),
    },
  });
  variantIds.push(almostAvailableVariant.id);

  const inactiveVariant = await prisma.productVariant.create({
    data: {
      productId: availableProduct.id,
      name: "Me3zi",
      pricePerKg: new Prisma.Decimal("150.00"),
      isActive: false,
    },
  });
  variantIds.push(inactiveVariant.id);

  const variantWithoutInventory = await prisma.productVariant.create({
    data: {
      productId: availableProduct.id,
      name: "No stock record",
      pricePerKg: new Prisma.Decimal("99.00"),
    },
  });
  variantIds.push(variantWithoutInventory.id);

  await prisma.inventoryStock.createMany({
    data: [
      {
        productVariantId: availableVariant.id,
        onHandKg: new Prisma.Decimal("2.345"),
        reservedKg: new Prisma.Decimal("1.345"),
      },
      {
        productVariantId: almostAvailableVariant.id,
        onHandKg: new Prisma.Decimal("1.999"),
        reservedKg: new Prisma.Decimal("1.000"),
      },
      {
        productVariantId: inactiveVariant.id,
        onHandKg: new Prisma.Decimal("5.000"),
      },
    ],
  });

  const soldOutProduct = await prisma.product.create({
    data: { name: `T03 sold out ${nameSuffix}` },
  });
  productIds.push(soldOutProduct.id);

  const soldOutVariant = await prisma.productVariant.create({
    data: {
      productId: soldOutProduct.id,
      name: "Ghenmi",
      pricePerKg: new Prisma.Decimal("101.00"),
    },
  });
  variantIds.push(soldOutVariant.id);
  await prisma.inventoryStock.create({
    data: {
      productVariantId: soldOutVariant.id,
      onHandKg: new Prisma.Decimal("1.500"),
      reservedKg: new Prisma.Decimal("1.000"),
    },
  });

  const inactiveProduct = await prisma.product.create({
    data: { name: `T03 inactive ${nameSuffix}`, isActive: false },
  });
  productIds.push(inactiveProduct.id);

  const inactiveProductVariant = await prisma.productVariant.create({
    data: {
      productId: inactiveProduct.id,
      name: "Ghenmi",
      pricePerKg: new Prisma.Decimal("120.00"),
    },
  });
  variantIds.push(inactiveProductVariant.id);
  await prisma.inventoryStock.create({
    data: {
      productVariantId: inactiveProductVariant.id,
      onHandKg: new Prisma.Decimal("2.000"),
    },
  });

  const emptyProduct = await prisma.product.create({
    data: { name: `T03 no variants ${nameSuffix}` },
  });
  productIds.push(emptyProduct.id);

  const activeCategory = await prisma.category.create({
    data: {
      name: `T03 category ${nameSuffix}`,
      slug: `t03-category-${nameSuffix}`,
    },
  });
  categoryIds.push(activeCategory.id);

  const secondActiveCategory = await prisma.category.create({
    data: {
      name: `T03 second category ${nameSuffix}`,
      slug: `t03-second-category-${nameSuffix}`,
    },
  });
  categoryIds.push(secondActiveCategory.id);

  const inactiveCategory = await prisma.category.create({
    data: {
      name: `T03 inactive category ${nameSuffix}`,
      slug: `t03-inactive-category-${nameSuffix}`,
      isActive: false,
    },
  });
  categoryIds.push(inactiveCategory.id);

  await prisma.productCategory.createMany({
    data: [
      {
        productId: availableProduct.id,
        categoryId: activeCategory.id,
      },
      {
        productId: availableProduct.id,
        categoryId: secondActiveCategory.id,
      },
      {
        productId: availableProduct.id,
        categoryId: inactiveCategory.id,
      },
      {
        productId: soldOutProduct.id,
        categoryId: activeCategory.id,
      },
    ],
  });

  server = createApp().listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server?.once("error", reject);
    server?.once("listening", resolve);
  });

  const address = server.address();
  assert.ok(address && typeof address !== "string");

  const response = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/products`,
  );
  assert.equal(response.status, 200);
  const responseBody: unknown = await response.json();
  assert.ok(isCatalogResponse(responseBody));

  const returnedProduct = responseBody.products.find(
    (product) => product.id === availableProduct.id,
  );
  assert.deepEqual(returnedProduct, {
    id: availableProduct.id,
    name: availableProduct.name,
    description: availableProduct.description,
    variants: [
      {
        id: availableVariant.id,
        name: "Ghenmi",
        pricePerKg: "125.50",
      },
    ],
  });

  for (const hiddenProductId of [
    soldOutProduct.id,
    inactiveProduct.id,
    emptyProduct.id,
  ]) {
    assert.equal(
      responseBody.products.some((product) => product.id === hiddenProductId),
      false,
    );
  }

  const categoriesResponse = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/categories`,
  );
  assert.equal(categoriesResponse.status, 200);
  const categoriesBody: unknown = await categoriesResponse.json();
  assert.ok(isCategoriesResponse(categoriesBody));
  assert.deepEqual(
    categoriesBody.categories.find(
      (category) => category.id === activeCategory.id,
    ),
    {
      id: activeCategory.id,
      name: activeCategory.name,
      slug: activeCategory.slug,
    },
  );
  assert.equal(
    categoriesBody.categories.some(
      (category) => category.id === inactiveCategory.id,
    ),
    false,
  );

  const activeCategoryResponse = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/products?category=${activeCategory.slug}`,
  );
  assert.equal(activeCategoryResponse.status, 200);
  const activeCategoryBody: unknown = await activeCategoryResponse.json();
  assert.ok(isCatalogResponse(activeCategoryBody));
  assert.deepEqual(
    activeCategoryBody.products.map((product) => product.id),
    [availableProduct.id],
  );

  const secondCategoryResponse = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/products?category=${secondActiveCategory.slug}`,
  );
  assert.equal(secondCategoryResponse.status, 200);
  const secondCategoryBody: unknown = await secondCategoryResponse.json();
  assert.ok(isCatalogResponse(secondCategoryBody));
  assert.deepEqual(
    secondCategoryBody.products.map((product) => product.id),
    [availableProduct.id],
  );

  for (const slug of [
    `missing-category-${nameSuffix}`,
    inactiveCategory.slug,
  ]) {
    const emptyCategoryResponse: Response = await fetch(
      `http://127.0.0.1:${address.port}/api/catalog/products?category=${slug}`,
    );
    assert.equal(emptyCategoryResponse.status, 200);
    const emptyCategoryBody: unknown = await emptyCategoryResponse.json();
    assert.ok(isCatalogResponse(emptyCategoryBody));
    assert.deepEqual(emptyCategoryBody.products, []);
  }

  const emptyCategoryQueryResponse = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/products?category=`,
  );
  assert.equal(emptyCategoryQueryResponse.status, 400);
  assert.deepEqual(await emptyCategoryQueryResponse.json(), {
    error: {
      code: "INVALID_QUERY",
      message:
        "The category query must be one lowercase slug with letters, digits, and single hyphens.",
    },
  });

  const malformedCategoryQueryResponse = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/products?category=Not%20a%20slug`,
  );
  assert.equal(malformedCategoryQueryResponse.status, 400);

  const newlineCategoryQueryResponse = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/products?category=${activeCategory.slug}%0A`,
  );
  assert.equal(newlineCategoryQueryResponse.status, 400);

  const repeatedCategoryQueryResponse = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/products?category=one&category=two`,
  );
  assert.equal(repeatedCategoryQueryResponse.status, 400);
});
