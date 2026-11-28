import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderItemsTable, OrderProgress } from "@/components/orders/order-parts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSeller } from "@/lib/auth";
import { DELIVERY_LABELS, PAYMENT_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatDate, formatOrderNumber } from "@/lib/format";
import { VEHICLE_LABELS } from "@/lib/vehicles";
import { StatusForm } from "./status-form";

export default async function SellerOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { seller } = await requireSeller();
  const { id } = await params;
  const o = await db.order.findFirst({ where: { id, sellerId: seller.id }, include: { items: true } });
  if (!o) notFound();

  return (
    <div className="space-y-4">
      <Link href="/seller/orders" className="text-sm text-muted-foreground hover:text-primary">← Все заказы</Link>
      <div>
        <h2 className="text-xl font-bold">Заказ {formatOrderNumber(o.orderNumber)}</h2>
        <p className="text-sm text-muted-foreground">от {formatDate(o.createdAt)}</p>
      </div>
      <Card className="p-4">
        <OrderProgress status={o.status} />
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Состав</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderItemsTable
                items={o.items}
                totals={{ amount: o.totalAmount, weightKg: o.totalWeightKg, volumeM3: o.totalVolumeM3, deliveryCost: o.deliveryCost }}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Покупатель и получение</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              <p><span className="text-muted-foreground">Получатель:</span> {o.contactName}</p>
              <p>
                <span className="text-muted-foreground">Телефон:</span>{" "}
                <a href={`tel:${o.contactPhone}`} className="text-primary">{o.contactPhone}</a>
              </p>
              {o.companyName && <p><span className="text-muted-foreground">Компания:</span> {o.companyName}</p>}
              {o.taxId && <p><span className="text-muted-foreground">БИН/ИИН:</span> {o.taxId}</p>}
              <p><span className="text-muted-foreground">Способ:</span> {DELIVERY_LABELS[o.deliveryType]}</p>
              <p><span className="text-muted-foreground">Оплата:</span> {PAYMENT_LABELS[o.paymentMethod]}</p>
              {o.deliveryAddress && <p className="sm:col-span-2"><span className="text-muted-foreground">Адрес:</span> {o.deliveryAddress}</p>}
              {o.vehicleType && <p><span className="text-muted-foreground">Транспорт:</span> {VEHICLE_LABELS[o.vehicleType]}</p>}
              {o.comment && (
                <p className="rounded-md bg-muted p-2 sm:col-span-2">
                  <span className="text-muted-foreground">Комментарий покупателя:</span> {o.comment}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
        <Card className="lg:sticky lg:top-20 lg:self-start">
          <CardHeader>
            <CardTitle>Обработка заказа</CardTitle>
          </CardHeader>
          <CardContent>
            <StatusForm
              orderId={o.id}
              status={o.status}
              sellerComment={o.sellerComment ?? ""}
              deliveryCost={o.deliveryCost}
              isDelivery={o.deliveryType === "delivery"}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
