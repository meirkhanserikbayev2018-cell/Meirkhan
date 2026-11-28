import { Badge, Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { VerifyToggle } from "./verify-toggle";

export const metadata = { title: "Поставщики" };

export default async function AdminSellers() {
  const sellers = await db.sellerProfile.findMany({
    orderBy: { createdAt: "desc" },
    include: { user: { select: { email: true, name: true } }, _count: { select: { products: true, orders: true } } },
  });
  return (
    <div className="space-y-2">
      {sellers.map((s) => (
        <Card key={s.id} className="grid gap-3 p-4 md:grid-cols-[1fr_auto] md:items-center">
          <div className="space-y-0.5">
            <p className="flex flex-wrap items-center gap-2 font-medium">
              {s.companyName}
              {s.isVerified ? <Badge variant="success">Проверен</Badge> : <Badge variant="warning">Не проверен</Badge>}
            </p>
            <p className="text-xs text-muted-foreground">
              {s.city} · {s.warehouseAddress}
            </p>
            <p className="text-xs text-muted-foreground">
              {s.user.name} · {s.user.email} · товаров: {s._count.products} · заказов: {s._count.orders} · мин. заказ{" "}
              {formatPrice(s.minOrderAmount)}
            </p>
          </div>
          <VerifyToggle id={s.id} isVerified={s.isVerified} />
        </Card>
      ))}
    </div>
  );
}
