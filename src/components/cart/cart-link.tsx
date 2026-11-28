"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCart } from "./cart-provider";

export function CartLink() {
  const { count, ready } = useCart();
  return (
    <Link href="/cart" className="relative flex items-center gap-1 rounded-md px-2 py-2 text-sm hover:bg-muted" title="Корзина">
      <ShoppingCart className="h-5 w-5" />
      <span className="hidden lg:inline">Корзина</span>
      {ready && count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
