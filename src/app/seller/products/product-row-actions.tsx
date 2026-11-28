"use client";

import { useActionState, useTransition } from "react";
import { quickUpdateProduct, setProductActive } from "@/actions/seller";
import { Button } from "@/components/ui/button";

export function QuickEdit({ id, basePrice, stockQuantity, unit }: { id: string; basePrice: number; stockQuantity: number; unit: string }) {
  const [state, action, pending] = useActionState(quickUpdateProduct, undefined);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="text-xs text-muted-foreground">
        Цена, ₸/{unit}
        <input name="basePrice" defaultValue={basePrice} inputMode="decimal" className="mt-0.5 block h-8 w-28 rounded-md border border-border px-2 text-sm text-zinc-900" />
      </label>
      <label className="text-xs text-muted-foreground">
        Остаток, {unit}
        <input name="stockQuantity" defaultValue={stockQuantity} inputMode="decimal" className="mt-0.5 block h-8 w-24 rounded-md border border-border px-2 text-sm text-zinc-900" />
      </label>
      <Button size="sm" variant="secondary" disabled={pending}>
        {pending ? "…" : "OK"}
      </Button>
      {state && (
        <span className={state.ok ? "text-xs text-green-700" : "text-xs text-red-600"}>{state.ok ? state.message : state.error}</span>
      )}
    </form>
  );
}

export function ArchiveToggle({ id, isActive }: { id: string; isActive: boolean }) {
  const [pending, start] = useTransition();
  return (
    <Button size="sm" variant="ghost" disabled={pending} onClick={() => start(() => setProductActive(id, !isActive))}>
      {isActive ? "В архив" : "Вернуть"}
    </Button>
  );
}
