import { OrderStatusBadge } from "@/components/orders/order-parts";
import { Card } from "@/components/ui/card";
import { DELIVERY_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatDate, formatOrderNumber, formatPrice, formatWeight } from "@/lib/format";

export const metadata = { title: "Все заказы" };

export default async function AdminOrders() {
  const orders = await db.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { seller: { select: { companyName: true } }, buyer: { select: { email: true } }, _count: { select: { items: true } } },
  });
  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            {["№", "Дата", "Покупатель", "Поставщик", "Получение", "Вес", "Сумма", "Статус"].map((h) => (
              <th key={h} className="p-3 font-normal">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-b border-border last:border-0">
              <td className="p-3 font-medium">{formatOrderNumber(o.orderNumber)}</td>
              <td className="p-3 whitespace-nowrap">{formatDate(o.createdAt)}</td>
              <td className="p-3">{o.contactName}<br /><span className="text-xs text-muted-foreground">{o.buyer.email}</span></td>
              <td className="p-3">{o.seller.companyName}</td>
              <td className="p-3">{DELIVERY_LABELS[o.deliveryType]}</td>
              <td className="p-3 whitespace-nowrap">{formatWeight(o.totalWeightKg)}</td>
              <td className="p-3 whitespace-nowrap font-medium">{formatPrice(o.totalAmount)}</td>
              <td className="p-3"><OrderStatusBadge status={o.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
