export interface CatalogVariant {
  id: string;
  name: string;
  pricePerKg: string;
}

export interface CatalogProduct {
  id: string;
  name: string;
  description: string | null;
  variants: CatalogVariant[];
}

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
}
