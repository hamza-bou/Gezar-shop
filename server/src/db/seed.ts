import { Prisma } from "../generated/prisma/client.ts";
import { prisma } from "./prisma.ts";

const demoProducts = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Kefta",
    description: "Demo item for local testing. Price and stock are fictional.",
    variants: [
      {
        id: "00000000-0000-4000-8000-000000000101",
        name: "Ghenmi",
        pricePerKg: "100.00",
        onHandKg: "8.000",
        reservedKg: "1.000",
        isActive: true,
      },
      {
        id: "00000000-0000-4000-8000-000000000102",
        name: "Bekri",
        pricePerKg: "110.00",
        onHandKg: "3.000",
        reservedKg: "1.000",
        isActive: true,
      },
      {
        id: "00000000-0000-4000-8000-000000000103",
        name: "Me3zi",
        pricePerKg: "120.00",
        onHandKg: "0.500",
        reservedKg: "0.000",
        isActive: true,
      },
    ],
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "Cotlit",
    description: "Demo item for local testing. Price and stock are fictional.",
    variants: [
      {
        id: "00000000-0000-4000-8000-000000000104",
        name: "Ghenmi",
        pricePerKg: "130.00",
        onHandKg: "6.000",
        reservedKg: "1.000",
        isActive: true,
      },
      {
        id: "00000000-0000-4000-8000-000000000105",
        name: "Bekri",
        pricePerKg: "140.00",
        onHandKg: "1.000",
        reservedKg: "1.000",
        isActive: true,
      },
      {
        id: "00000000-0000-4000-8000-000000000106",
        name: "Me3zi",
        pricePerKg: "150.00",
        onHandKg: "4.000",
        reservedKg: "0.000",
        isActive: true,
      },
    ],
  },
] as const;

const demoCategories = [
  {
    id: "00000000-0000-4000-8000-000000000201",
    name: "Demo - Prepared meat",
    slug: "demo-prepared-meat",
    productId: "00000000-0000-4000-8000-000000000001",
  },
  {
    id: "00000000-0000-4000-8000-000000000202",
    name: "Demo - Meat cuts",
    slug: "demo-meat-cuts",
    productId: "00000000-0000-4000-8000-000000000002",
  },
] as const;

async function seedDemoCatalog() {
  if (process.env["NODE_ENV"] === "production") {
    throw new Error("Demo catalog data cannot be seeded in production");
  }

  for (const product of demoProducts) {
    await prisma.product.upsert({
      where: { id: product.id },
      create: {
        id: product.id,
        name: product.name,
        description: product.description,
        isActive: true,
      },
      update: {
        name: product.name,
        description: product.description,
        isActive: true,
      },
    });

    for (const variant of product.variants) {
      await prisma.productVariant.upsert({
        where: { id: variant.id },
        create: {
          id: variant.id,
          productId: product.id,
          name: variant.name,
          pricePerKg: new Prisma.Decimal(variant.pricePerKg),
          isActive: variant.isActive,
        },
        update: {
          productId: product.id,
          name: variant.name,
          pricePerKg: new Prisma.Decimal(variant.pricePerKg),
          isActive: variant.isActive,
        },
      });

      await prisma.inventoryStock.upsert({
        where: { productVariantId: variant.id },
        create: {
          productVariantId: variant.id,
          onHandKg: new Prisma.Decimal(variant.onHandKg),
          reservedKg: new Prisma.Decimal(variant.reservedKg),
        },
        update: {
          onHandKg: new Prisma.Decimal(variant.onHandKg),
          reservedKg: new Prisma.Decimal(variant.reservedKg),
        },
      });
    }
  }

  for (const category of demoCategories) {
    await prisma.category.upsert({
      where: { id: category.id },
      create: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        isActive: true,
      },
      update: {
        name: category.name,
        slug: category.slug,
        isActive: true,
      },
    });

    await prisma.productCategory.upsert({
      where: {
        productId_categoryId: {
          productId: category.productId,
          categoryId: category.id,
        },
      },
      create: {
        productId: category.productId,
        categoryId: category.id,
      },
      update: {},
    });
  }

  console.info("Seeded 2 demo products, 6 variations, and 2 demo categories.");
}

try {
  await seedDemoCatalog();
} finally {
  await prisma.$disconnect();
}
