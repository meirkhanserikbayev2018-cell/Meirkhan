import Link from "next/link";
import type { ModerationStatus } from "@prisma/client";
import { Badge, Card } from "@/components/ui/card";
import { MODERATION_LABELS, UNIT_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ModerationButtons } from "./moderation-buttons";

export const metadata = { title: "Модерация товаров" };

const STATUSES: ModerationStatus[] = ["PENDING", "APPROVED", "REJECTED"];

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = STATUSES.includes(status as ModerationStatus) ? (status as ModerationStatus) : "PENDING";
  const products = await db.product.findMany({
    where: { moderationStatus: filter },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { seller: { select: { companyName: true, isVerified: true } }, category: { select: { name: true } }, _count: { select: { attributes: true, priceTiers: true } } },
  });
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {STATUSES.map((s) => (
          <Link key={s} href={`/admin/products?status=${s}`} className={cn("rounded-full border border-border px-3 py-1 text-sm", filter === s && "border-primary bg-primary text-white")}>
            {MODERATION_LABELS[s]}
          </Link>
        ))}
      </div>
      {products.length === 0 ? (
        <Card className="p-10 text-center text-muted-foreground">Пусто</Card>
      ) : (
        products.map((p) => (
          <Card key={p.id} className="grid gap-3 p-4 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <Link href={`/product/${p.slug}`} className="font-medium hover:text-primary" target="_blank">
                {p.title}
              </Link>
              <p className="text-xs text-muted-foreground">
                {p.seller.companyName} {p.seller.isVerified ? "✓" : "(не проверен)"} · {p.category.name} · {p.sku} ·{" "}
                {formatPrice(p.basePrice)}/{UNIT_LABELS[p.unit]} · {p._count.attributes} характ. · {p._count.priceTiers} опт. порогов
              </p>
              {!p.isActive && <Badge variant="muted">в архиве у продавца</Badge>}
              {p.moderationNote && <p className="text-xs text-red-700">Причина: {p.moderationNote}</p>}
            </div>
            <ModerationButtons id={p.id} status={p.moderationStatus} />
          </Card>
        ))
      )}
    </div>
  );
}
