"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { getRepeatItems } from "@/actions/orders";
import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";

export function RepeatOrderButton({ orderId, size = "default" }: { orderId: string; size?: "sm" | "default" }) {
  const router = useRouter();
  const { add } = useCart();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      size={size}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const { items, skipped } = await getRepeatItems(orderId);
          items.forEach((i) => add(i.productId, i.quantity, i.step));
          if (skipped > 0) alert(`${skipped} поз. больше не продаются и не добавлены в корзину`);
          router.push("/cart");
        })
      }
    >
      <RotateCcw className="h-4 w-4" /> Повторить заказ
    </Button>
  );
}
