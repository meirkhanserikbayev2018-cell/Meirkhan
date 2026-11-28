import "server-only";
import { db } from "./db";
import type { CartProduct } from "./cart-types";

export async function loadCartProducts(ids: string[]): Promise<CartProduct[]> {
  if (ids.length === 0) return [];
  const rows = await db.product.findMany({
    where: { id: { in: ids.slice(0, 200) } },
    include: {
      priceTiers: { orderBy: { minQuantity: "asc" } },
      seller: true,
    },
  });
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    sku: p.sku,
    image: p.images[0] ?? null,
    unit: p.unit,
    stepQuantity: p.stepQuantity,
    packageInfo: p.packageInfo,
    basePrice: p.basePrice,
    priceTiers: p.priceTiers.map((t) => ({ minQuantity: t.minQuantity, price: t.price })),
    weightKg: p.weightKg,
    volumeM3: p.volumeM3,
    stockQuantity: p.stockQuantity,
    available: p.isActive && p.moderationStatus === "APPROVED",
    seller: {
      id: p.seller.id,
      companyName: p.seller.companyName,
      city: p.seller.city,
      warehouseAddress: p.seller.warehouseAddress,
      workingHours: p.seller.workingHours,
      minOrderAmount: p.seller.minOrderAmount,
    },
  }));
}
