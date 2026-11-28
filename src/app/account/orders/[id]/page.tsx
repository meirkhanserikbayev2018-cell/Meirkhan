import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { OrderItemsTable, OrderProgress } from "@/components/orders/order-parts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth";
import { DELIVERY_LABELS, PAYMENT_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatDate, formatOrderNumber } from "@/lib/format";
import { VEHICLE_LABELS } from "@/lib/vehicles";
import { RepeatOrderButton } from "../repeat-order-button";
import { CancelOrderButton } from "./cancel-button";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("buyer", "seller", "admin");
  const { id } = await params;
  const o = await db.order.findFirst({ where: { id, buyerId: user.id }, include: { items: true, seller: true } });
  if (!o) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link href="/account/orders" className="text-sm text-muted-foreground hover:text-primary">← Все заказы</Link>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Заказ {formatOrderNumber(o.orderNumber)}</h1>
          <p className="text-sm text-muted-foreground">от {formatDate(o.createdAt)}</p>
        </div>
        <div className="flex gap-2">
          {o.status === "NEW" && <CancelOrderButton orderId={o.id} />}
          <RepeatOrderButton orderId={o.id} />
        </div>
      </div>

      <Card className="p-4">
        <OrderProgress status={o.status} />
      </Card>

      {o.sellerComment && (
        <Card className="flex gap-3 border-blue-200 bg-blue-50 p-4 text-sm">
          <MessageSquare className="h-5 w-5 shrink-0 text-blue-700" />
          <div>
            <p className="font-medium text-blue-900">Комментарий поставщика</p>
            <p className="text-blue-900">{o.sellerComment}</p>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Состав заказа</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderItemsTable
            items={o.items}
            totals={{ amount: o.totalAmount, weightKg: o.totalWeightKg, volumeM3: o.totalVolumeM3, deliveryCost: o.deliveryCost }}
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Получение</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>
              <span className="text-muted-foreground">Способ:</span> {DELIVERY_LABELS[o.deliveryType]}
            </p>
            {o.deliveryType === "delivery" ? (
              <>
                <p>
                  <span className="text-muted-foreground">Адрес:</span> {o.deliveryAddress}
                </p>
                {o.vehicleType && (
                  <p>
                    <span className="text-muted-foreground">Транспорт:</span> {VEHICLE_LABELS[o.vehicleType]}
                  </p>
                )}
              </>
            ) : (
              <>
                <p>
                  <span className="text-muted-foreground">Склад:</span> {o.seller.warehouseAddress}
                </p>
                {o.seller.workingHours && (
                  <p>
                    <span className="text-muted-foreground">График:</span> {o.seller.workingHours}
                  </p>
                )}
              </>
            )}
            <p>
              <span className="text-muted-foreground">Оплата:</span> {PAYMENT_LABELS[o.paymentMethod]}
            </p>
            {o.comment && (
              <p>
                <span className="text-muted-foreground">Комментарий:</span> {o.comment}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Поставщик и контакты</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p className="font-medium">{o.seller.companyName}</p>
            {o.seller.phone && <p className="text-muted-foreground">{o.seller.phone}</p>}
            <p className="pt-2">
              <span className="text-muted-foreground">Получатель:</span> {o.contactName}, {o.contactPhone}
            </p>
            {o.companyName && (
              <p>
                <span className="text-muted-foreground">Компания:</span> {o.companyName}
                {o.taxId && `, БИН/ИИН ${o.taxId}`}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
