"use server";

import { loadCartProducts } from "@/lib/cart-products";

export async function getCartProducts(ids: string[]) {
  return loadCartProducts(ids.filter((x) => typeof x === "string"));
}
