"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CartItem } from "@/lib/cart-types";
import { normalizeQuantity, round } from "@/lib/pricing";

const STORAGE_KEY = "sm_cart_v1";

type CartContextValue = {
  items: CartItem[];
  ready: boolean;
  count: number;
  add: (productId: string, quantity: number, step: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  removeMany: (productIds: string[]) => void;
  clear: () => void;
  replaceAll: (items: CartItem[]) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function read(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((i) => typeof i?.productId === "string" && typeof i?.quantity === "number" && i.quantity > 0)
      : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setItems(read());
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && setItems(read());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback((fn: (prev: CartItem[]) => CartItem[]) => {
    setItems((prev) => {
      const next = fn(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      ready,
      count: items.length,
      add: (productId, quantity, step) =>
        update((prev) => {
          const existing = prev.find((i) => i.productId === productId);
          if (existing) {
            return prev.map((i) =>
              i.productId === productId ? { ...i, quantity: normalizeQuantity(round(i.quantity + quantity, 3), step) } : i,
            );
          }
          return [...prev, { productId, quantity: normalizeQuantity(quantity, step) }];
        }),
      setQuantity: (productId, quantity) =>
        update((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity } : i))),
      remove: (productId) => update((prev) => prev.filter((i) => i.productId !== productId)),
      removeMany: (ids) => update((prev) => prev.filter((i) => !ids.includes(i.productId))),
      clear: () => update(() => []),
      replaceAll: (next) => update(() => next),
    }),
    [items, ready, update],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
