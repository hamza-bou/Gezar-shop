import { prisma } from "../db/prisma.ts";

export function findActiveProducts() {
  return prisma.product.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      variants: {
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          pricePerKg: true,
          inventory: {
            select: {
              onHandKg: true,
              reservedKg: true,
            },
          },
        },
      },
    },
  });
}

export function findActiveCategories() {
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });
}
