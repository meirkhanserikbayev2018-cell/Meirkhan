"use client";

import { Check, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";

export function QuickAddButton({ productId, step }: { productId: string; step: number }) {
  const { add, items } = useCart();
  const [added, setAdded] = useState(false);
  const inCart = items.some((i) => i.productId === productId);
  return (
    <Button
      size="sm"
      variant={inCart ? "outline" : "default"}
      className="w-full"
      onClick={() => {
        add(productId, step, step);
        setAdded(true);
        setTimeout(() => setAdded(false), 1200);
      }}
    >
      {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
      {added ? "Добавлено" : inCart ? "Ещё" : "В корзину"}
    </Button>
  );
}
