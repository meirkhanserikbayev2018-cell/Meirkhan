import type { Unit } from "@prisma/client";

export type CartItem = { productId: string; quantity: number };

/** Данные товара, нужные корзине и чекауту для расчёта */
export type CartProduct = {
  id: string;
  slug: string;
  title: string;
  sku: string;
  image: string | null;
  unit: Unit;
  stepQuantity: number;
  packageInfo: string | null;
  basePrice: number;
  priceTiers: { minQuantity: number; price: number }[];
  weightKg: number;
  volumeM3: number;
  stockQuantity: number;
  available: boolean;
  seller: {
    id: string;
    companyName: string;
    city: string;
    warehouseAddress: string;
    workingHours: string | null;
    minOrderAmount: number;
  };
};
