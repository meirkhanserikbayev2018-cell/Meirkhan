import type { OrderStatus, Unit } from "@prisma/client";
import { ORDER_STATUS_COLORS, ORDER_STATUS_LABELS, UNIT_LABELS } from "@/lib/constants";
import { formatPrice, formatQty, formatVolume, formatWeight } from "@/lib/format";
import { cn } from "@/lib/utils";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", ORDER_STATUS_COLORS[status])}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

const STEPS: OrderStatus[] = ["NEW", "CONFIRMED", "SHIPPING", "COMPLETED"];

export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === "CANCELLED") return <OrderStatusBadge status={status} />;
  const idx = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-4 gap-1 text-[11px] sm:text-xs">
      {STEPS.map((s, i) => (
        <li key={s} className="space-y-1">
          <div className={cn("h-1.5 rounded-full", i <= idx ? "bg-primary" : "bg-zinc-200")} />
          <p className={cn(i <= idx ? "text-zinc-900" : "text-muted-foreground", i === idx && "font-semibold")}>
            {ORDER_STATUS_LABELS[s]}
          </p>
        </li>
      ))}
    </ol>
  );
}

type Item = {
  id: string;
  titleSnapshot: string;
  skuSnapshot: string;
  unitSnapshot: Unit;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  weightKg: number;
  stockReserved: number;
};

export function OrderItemsTable({
  items,
  totals,
}: {
  items: Item[];
  totals: { amount: number; weightKg: number; volumeM3: number; deliveryCost?: number | null };
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th className="py-2 font-normal">Товар</th>
            <th className="py-2 text-right font-normal">Кол-во</th>
            <th className="py-2 text-right font-normal">Цена</th>
            <th className="py-2 text-right font-normal">Вес</th>
            <th className="py-2 text-right font-normal">Сумма</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id} className="border-b border-border align-top">
              <td className="py-2 pr-2">
                <p>{i.titleSnapshot}</p>
                <p className="text-xs text-muted-foreground">
                  Арт. {i.skuSnapshot}
                  {i.stockReserved < i.quantity &&
                    ` · под заказ ${formatQty(i.quantity - i.stockReserved)} ${UNIT_LABELS[i.unitSnapshot]}`}
                </p>
              </td>
              <td className="py-2 text-right whitespace-nowrap">
                {formatQty(i.quantity)} {UNIT_LABELS[i.unitSnapshot]}
              </td>
              <td className="py-2 text-right whitespace-nowrap">{formatPrice(i.unitPrice)}</td>
              <td className="py-2 text-right whitespace-nowrap">{formatWeight(i.weightKg)}</td>
              <td className="py-2 text-right font-medium whitespace-nowrap">{formatPrice(i.totalPrice)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="pt-3 text-muted-foreground" colSpan={3}>
              Итого: {formatWeight(totals.weightKg)}, {formatVolume(totals.volumeM3)}
            </td>
            <td className="pt-3 text-right text-muted-foreground">Товары</td>
            <td className="pt-3 text-right font-semibold whitespace-nowrap">{formatPrice(totals.amount)}</td>
          </tr>
          {totals.deliveryCost != null && (
            <>
              <tr>
                <td colSpan={4} className="pt-1 text-right text-muted-foreground">Доставка</td>
                <td className="pt-1 text-right whitespace-nowrap">{formatPrice(totals.deliveryCost)}</td>
              </tr>
              <tr>
                <td colSpan={4} className="pt-1 text-right font-semibold">К оплате</td>
                <td className="pt-1 text-right text-base font-bold whitespace-nowrap">
                  {formatPrice(totals.amount + totals.deliveryCost)}
                </td>
              </tr>
            </>
          )}
        </tfoot>
      </table>
    </div>
  );
}
