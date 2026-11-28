import Link from "next/link";
import { StatCard } from "@/components/dashboard/dash-nav";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";

export const metadata = { title: "Админка" };

export default async function AdminHome() {
  const [pending, products, sellers, unverified, orders, gmv, buyers] = await Promise.all([
    db.product.count({ where: { moderationStatus: "PENDING" } }),
    db.product.count({ where: { moderationStatus: "APPROVED", isActive: true } }),
    db.sellerProfile.count(),
    db.sellerProfile.count({ where: { isVerified: false } }),
    db.order.count(),
    db.order.aggregate({ where: { status: { not: "CANCELLED" } }, _sum: { totalAmount: true } }),
    db.user.count({ where: { role: "buyer" } }),
  ]);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="На модерации" value={pending} />
        <StatCard label="Товаров в каталоге" value={products} />
        <StatCard label="Поставщиков" value={sellers} hint={unverified ? `${unverified} не проверены` : undefined} />
        <StatCard label="Покупателей" value={buyers} />
        <StatCard label="Заказов" value={orders} />
        <StatCard label="Оборот (без отменённых)" value={formatPrice(gmv._sum.totalAmount ?? 0)} />
      </div>
      {pending > 0 && (
        <Link href="/admin/products?status=PENDING" className="text-sm text-primary hover:underline">
          Проверить {pending} товар(ов) на модерации →
        </Link>
      )}
    </div>
  );
}
