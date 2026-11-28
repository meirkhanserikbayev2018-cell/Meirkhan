"use client";

import { useEffect, useState } from "react";
import { getCartProducts } from "@/actions/cart";
import type { CartProduct } from "@/lib/cart-types";
import { useCart } from "./cart-provider";

/** Подгружает актуальные данные товаров корзины с сервера (цены, остатки, поставщики) */
export function useCartProducts() {
  const { items, ready } = useCart();
  const [products, setProducts] = useState<Record<string, CartProduct>>({});
  const [loading, setLoading] = useState(true);
  const key = items.map((i) => i.productId).sort().join(",");

  useEffect(() => {
    if (!ready) return;
    const ids = key ? key.split(",") : [];
    const missing = ids.filter((id) => !products[id]);
    if (missing.length === 0) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getCartProducts(missing)
      .then((rows) => {
        if (cancelled) return;
        setProducts((prev) => {
          const next = { ...prev };
          for (const r of rows) next[r.id] = r;
          return next;
        });
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  return { products, loading: loading || !ready };
}
