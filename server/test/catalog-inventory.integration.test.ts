import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { Prisma } from "../src/generated/prisma/client.ts";
import { prisma } from "../src/db/prisma.ts";

const productName = `T02 integration ${randomUUID()}`;
let productId: string | undefined;
const variantIds: string[] = [];

after(async () => {
  if (variantIds.length > 0) {
    await prisma.inventoryStock.deleteMany({
      where: { productVariantId: { in: variantIds } },
    });
    await prisma.productVariant.deleteMany({
      where: { id: { in: variantIds } },
    });
  }

  if (productId) {
    await prisma.product.delete({ where: { id: productId } });
  }

  await prisma.$disconnect();
});

test("catalog variants own independent stock and database constraints are enforced", async () => {
  const product = await prisma.product.create({
    data: { name: productName },
  });
  productId = product.id;

  const ghenmi = await prisma.productVariant.create({
    data: {
      productId: product.id,
      name: "Ghenmi",
      pricePerKg: new Prisma.Decimal("100.00"),
    },
  });
  variantIds.push(ghenmi.id);

  const bekri = await prisma.productVariant.create({
    data: {
      productId: product.id,
      name: "Bekri",
      pricePerKg: new Prisma.Decimal("110.00"),
    },
  });
  variantIds.push(bekri.id);

  await prisma.inventoryStock.createMany({
    data: [
      {
        productVariantId: ghenmi.id,
        onHandKg: new Prisma.Decimal("1.250"),
      },
      {
        productVariantId: bekri.id,
        onHandKg: new Prisma.Decimal("3.500"),
      },
    ],
  });

  await prisma.inventoryStock.update({
    where: { productVariantId: ghenmi.id },
    data: { onHandKg: new Prisma.Decimal("2.345") },
  });

  const ghenmiStock = await prisma.inventoryStock.findUniqueOrThrow({
    where: { productVariantId: ghenmi.id },
  });
  const bekriStock = await prisma.inventoryStock.findUniqueOrThrow({
    where: { productVariantId: bekri.id },
  });

  assert.equal(ghenmiStock.onHandKg.toFixed(3), "2.345");
  assert.equal(bekriStock.onHandKg.toFixed(3), "3.500");

  await assert.rejects(
    prisma.productVariant.create({
      data: {
        productId: product.id,
        name: "Ghenmi",
        pricePerKg: new Prisma.Decimal("100.00"),
      },
    }),
    (error: unknown) =>
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002",
  );

  await assert.rejects(
    prisma.inventoryStock.update({
      where: { productVariantId: ghenmi.id },
      data: { reservedKg: new Prisma.Decimal("2.346") },
    }),
    (error: unknown) =>
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.message.includes("inventory_stock_reserved_not_above_on_hand"),
  );
});
