import {
  findActiveCategories,
  findActiveProducts,
} from "./catalog.repository.ts";

export async function getStoreCategories() {
  const categories = await findActiveCategories();
  return { categories };
}

export async function getStoreCatalog(categorySlug?: string) {
  const products = await findActiveProducts(categorySlug);

  return {
    products: products.flatMap((product) => {
      const variants = product.variants.flatMap((variant) => {
        const inventory = variant.inventory;
        if (!inventory) {
          return [];
        }

        const availableKg = inventory.onHandKg.minus(inventory.reservedKg);
        if (!availableKg.greaterThanOrEqualTo(1)) {
          return [];
        }

        return [
          {
            id: variant.id,
            name: variant.name,
            pricePerKg: variant.pricePerKg.toFixed(2),
          },
        ];
      });

      if (variants.length === 0) {
        return [];
      }

      return [
        {
          id: product.id,
          name: product.name,
          description: product.description,
          variants,
        },
      ];
    }),
  };
}
