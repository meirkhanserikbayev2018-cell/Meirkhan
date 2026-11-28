import type { CartItem, CartProduct } from "@/lib/cart-types";
import { calcLine, calcTotals } from "@/lib/pricing";
import { needsCrane, recommendVehicle } from "@/lib/vehicles";

export type CartLine = CartItem & { product: CartProduct; calc: ReturnType<typeof calcLine> };

export type SellerGroup = {
  seller: CartProduct["seller"];
  lines: CartLine[];
  totals: ReturnType<typeof calcTotals>;
  belowMinimum: boolean;
  vehicle: ReturnType<typeof recommendVehicle>;
};

/** Группирует позиции корзины по поставщикам и считает итоги по каждому */
export function groupCart(items: CartItem[], products: Record<string, CartProduct>) {
  const groups = new Map<string, SellerGroup>();
  const missing: CartItem[] = [];
  for (const item of items) {
    const product = products[item.productId];
    if (!product || !product.available) {
      missing.push(item);
      continue;
    }
    const input = { ...product, quantity: item.quantity };
    const line: CartLine = { ...item, product, calc: calcLine(input) };
    const g = groups.get(product.seller.id);
    if (g) g.lines.push(line);
    else groups.set(product.seller.id, { seller: product.seller, lines: [line] } as SellerGroup);
  }
  const list = [...groups.values()].map((g) => {
    const totals = calcTotals(g.lines.map((l) => ({ ...l.product, quantity: l.quantity })));
    return {
      ...g,
      totals,
      belowMinimum: totals.amount < g.seller.minOrderAmount,
      vehicle: recommendVehicle(totals.weightKg, totals.volumeM3, needsCrane(g.lines.map((l) => l.product))),
    };
  });
  const all = calcTotals(list.flatMap((g) => g.lines.map((l) => ({ ...l.product, quantity: l.quantity }))));
  return { groups: list, totals: all, missing };
}
