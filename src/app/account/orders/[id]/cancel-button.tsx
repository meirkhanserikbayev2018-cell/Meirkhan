"use client";

import { useTransition } from "react";
import { cancelOrderByBuyer } from "@/actions/orders";
import { Button } from "@/components/ui/button";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      className="text-red-600"
      disabled={pending}
      onClick={() => {
        if (!confirm("Отменить заказ?")) return;
        start(async () => {
          const r = await cancelOrderByBuyer(orderId);
          if (!r.ok) alert(r.error);
        });
      }}
    >
      Отменить заказ
    </Button>
  );
}
