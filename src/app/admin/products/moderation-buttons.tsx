"use client";

import { useTransition } from "react";
import type { ModerationStatus } from "@prisma/client";
import { moderateProduct } from "@/actions/admin";
import { Button } from "@/components/ui/button";

export function ModerationButtons({ id, status }: { id: string; status: ModerationStatus }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex gap-2">
      {status !== "APPROVED" && (
        <Button size="sm" disabled={pending} onClick={() => start(() => moderateProduct(id, "APPROVED"))}>
          Одобрить
        </Button>
      )}
      {status !== "REJECTED" && (
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => {
            const note = prompt("Причина отклонения (увидит поставщик):") ?? undefined;
            if (note === undefined) return;
            start(() => moderateProduct(id, "REJECTED", note));
          }}
        >
          Отклонить
        </Button>
      )}
    </div>
  );
}
