export interface AdminUser {
  id: string;
  email: string;
  role: "admin";
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export interface Variant {
  id: string;
  name: string;
  pricePerKg: string;
  isActive: boolean;
  inventory: {
    onHandKg: string;
    reservedKg: string;
    updatedAt: string;
  } | null;
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  categories: Category[];
  variants: Variant[];
}

export interface StockRow {
  id: string;
  name: string;
  isActive: boolean;
  product: { id: string; name: string; isActive: boolean };
  inventory: {
    onHandKg: string;
    reservedKg: string;
    availableKg: string;
  } | null;
}

export interface OrderItem {
  id: string;
  productNameSnapshot: string;
  variantNameSnapshot: string;
  quantityKg: number;
  unitPricePerKg: string;
  lineTotal: string;
}

export interface Order {
  id: string;
  status: "NEW" | "PREPARED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
  currencyCode: string;
  totalAmount: string;
  createdAt: string;
  items: OrderItem[];
}

export interface AdminUserRow {
  id: string;
  email: string;
  role: "customer" | "admin";
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
