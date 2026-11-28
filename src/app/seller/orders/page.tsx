import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { OrderStatusBadge } from "@/components/orders/order-parts";
import { Card } from "@/components/ui/card";
import { requireSeller } from "@/lib/auth";
import { DELIVERY_LABELS, ORDER_STATUS_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatDate, formatOrderNumber, formatPrice, formatVolume, formatWeight } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata = { title: "Входящие заказы" };

const STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];

export default async function SellerOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { seller } = await requireSeller();
  const { status } = await searchParams;
  const filter = STATUSES.includes(status as OrderStatus) ? (status as OrderStatus) : undefined;
  const [orders, counts] = await Promise.all([
    db.order.findMany({
      where: { sellerId: seller.id, ...(filter ? { status: filter } : {}) },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { items: true } } },
    }),
    db.order.groupBy({ by: ["status"], where: { sellerId: seller.id }, _count: true }),
  ]);
  const countOf = (s: OrderStatus) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <div className="space-y-4">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4">
        <Link href="/seller/orders" className={cn("shrink-0 rounded-full border border-border px-3 py-1 text-sm", !filter && "border-primary bg-primary text-white")}>
          Все
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/seller/orders?status=${s}`}
            className={cn("shrink-0 rounded-full border border-border px-3 py-1 text-sm", filter === s && "border-primary bg-primary text-white")}
          >
            {ORDER_STATUS_LABELS[s]} ({countOf(s)})
          </Link>
        ))}
      </div>
      {orders.length === 0 ? (
        <Card className="p-10 text-center text-muted-foreground">Заказов нет</Card>
      ) : (
        <div className="space-y-2">
          {orders.map((o) => (
            <Link key={o.id} href={`/seller/orders/${o.id}`} className="block">
              <Card className="grid gap-2 p-4 hover:shadow-md sm:grid-cols-[1fr_auto] sm:items-center">
                <div>
                  <p className="font-semibold">
                    {formatOrderNumber(o.orderNumber)} · {o.contactName}
                    {o.companyName && <span className="font-normal text-muted-foreground"> ({o.companyName})</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(o.createdAt)} · {DELIVERY_LABELS[o.deliveryType]} · {o._count.items} поз. ·{" "}
                    {formatWeight(o.totalWeightKg)} · {formatVolume(o.totalVolumeM3)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{formatPrice(o.totalAmount)}</span>
                  <OrderStatusBadge status={o.status} />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
