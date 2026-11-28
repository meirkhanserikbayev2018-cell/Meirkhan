import Link from "next/link";
import { OrderStatusBadge } from "@/components/orders/order-parts";
import { Alert, Card } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { DELIVERY_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatDate, formatOrderNumber, formatPrice, formatWeight } from "@/lib/format";
import { RepeatOrderButton } from "./repeat-order-button";

export const metadata = { title: "Мои заказы" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const user = await requireRole("buyer", "seller", "admin");
  const { created } = await searchParams;
  const orders = await db.order.findMany({
    where: { buyerId: user.id },
    orderBy: { createdAt: "desc" },
    include: { seller: { select: { companyName: true } }, items: { select: { titleSnapshot: true } } },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Мои заказы</h1>
      {created && (
        <Alert variant="success">
          Заказ оформлен{Number(created) > 1 ? ` — создано ${created} заказа у разных поставщиков` : ""}. Поставщик свяжется
          с вами для подтверждения.
        </Alert>
      )}
      {orders.length === 0 ? (
        <Card className="p-10 text-center text-muted-foreground">
          Заказов пока нет. <Link href="/catalog" className="text-primary hover:underline">Перейти в каталог</Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Card key={o.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link href={`/account/orders/${o.id}`} className="font-semibold hover:text-primary">
                    Заказ {formatOrderNumber(o.orderNumber)}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(o.createdAt)} · {o.seller.companyName} · {DELIVERY_LABELS[o.deliveryType]}
                  </p>
                </div>
                <OrderStatusBadge status={o.status} />
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                {o.items.map((i) => i.titleSnapshot).join(", ")}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm">
                  <b>{formatPrice(o.totalAmount)}</b>
                  <span className="text-muted-foreground"> · {o.items.length} поз. · {formatWeight(o.totalWeightKg)}</span>
                </p>
                <div className="flex gap-2">
                  <RepeatOrderButton orderId={o.id} size="sm" />
                  <Link
                    href={`/account/orders/${o.id}`}
                    className="inline-flex h-8 items-center rounded-md border border-border px-3 text-xs font-medium hover:bg-muted"
                  >
                    Подробнее
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
