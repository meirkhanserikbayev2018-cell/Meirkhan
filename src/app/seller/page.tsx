import Link from "next/link";
import { StatCard } from "@/components/dashboard/dash-nav";
import { OrderStatusBadge } from "@/components/orders/order-parts";
import { Card } from "@/components/ui/card";
import { requireSeller } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatOrderNumber, formatPrice, formatWeight } from "@/lib/format";

export const metadata = { title: "Кабинет поставщика" };

export default async function SellerHome() {
  const { seller } = await requireSeller();
  const [active, pending, outOfStock, newOrders, inWork, revenue, recent] = await Promise.all([
    db.product.count({ where: { sellerId: seller.id, isActive: true, moderationStatus: "APPROVED" } }),
    db.product.count({ where: { sellerId: seller.id, moderationStatus: "PENDING" } }),
    db.product.count({ where: { sellerId: seller.id, isActive: true, stockQuantity: { lte: 0 } } }),
    db.order.count({ where: { sellerId: seller.id, status: "NEW" } }),
    db.order.count({ where: { sellerId: seller.id, status: { in: ["CONFIRMED", "SHIPPING"] } } }),
    db.order.aggregate({ where: { sellerId: seller.id, status: "COMPLETED" }, _sum: { totalAmount: true } }),
    db.order.findMany({ where: { sellerId: seller.id }, orderBy: { createdAt: "desc" }, take: 5, include: { _count: { select: { items: true } } } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Новые заказы" value={newOrders} hint="ждут подтверждения" />
        <StatCard label="В работе" value={inWork} />
        <StatCard label="Товаров в каталоге" value={active} hint={pending ? `${pending} на модерации` : undefined} />
        <StatCard label="Выручка (выполненные)" value={formatPrice(revenue._sum.totalAmount ?? 0)} />
      </div>
      {outOfStock > 0 && (
        <p className="text-sm text-amber-700">
          {outOfStock} товар(ов) с нулевым остатком отображаются как «Под заказ».{" "}
          <Link href="/seller/products" className="underline">Обновить остатки</Link>
        </p>
      )}
      <Card>
        <div className="flex items-center justify-between border-b border-border p-4">
          <h2 className="font-semibold">Последние заказы</h2>
          <Link href="/seller/orders" className="text-sm text-primary hover:underline">Все заказы →</Link>
        </div>
        {recent.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Заказов пока нет</p>
        ) : (
          <ul className="divide-y divide-border">
            {recent.map((o) => (
              <li key={o.id}>
                <Link href={`/seller/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-muted">
                  <div>
                    <p className="font-medium">{formatOrderNumber(o.orderNumber)} · {o.contactName}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(o.createdAt)} · {o._count.items} поз. · {formatWeight(o.totalWeightKg)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{formatPrice(o.totalAmount)}</span>
                    <OrderStatusBadge status={o.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
