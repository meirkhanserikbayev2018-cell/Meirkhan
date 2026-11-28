import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, Badge, Card } from "@/components/ui/card";
import { requireSeller } from "@/lib/auth";
import { MODERATION_LABELS, UNIT_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";
import { ArchiveToggle, QuickEdit } from "./product-row-actions";

export const metadata = { title: "Мои товары" };

export default async function SellerProducts({
  searchParams,
}: {
  searchParams: Promise<{ show?: string; q?: string; moderated?: string }>;
}) {
  const { seller } = await requireSeller();
  const { show = "active", q, moderated } = await searchParams;
  const products = await db.product.findMany({
    where: {
      sellerId: seller.id,
      isActive: show !== "archived",
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: { category: { select: { name: true } }, _count: { select: { priceTiers: true } } },
  });

  return (
    <div className="space-y-4">
      {moderated && (
        <Alert variant="info">Товар сохранён и отправлен на модерацию — он появится в каталоге после проверки.</Alert>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-lg bg-muted p-1 text-sm">
          {[
            ["active", "Активные"],
            ["archived", "Архив"],
          ].map(([k, l]) => (
            <Link key={k} href={`/seller/products?show=${k}`} className={cn("rounded-md px-3 py-1", show === k && "bg-white shadow-sm")}>
              {l}
            </Link>
          ))}
        </div>
        <form className="flex flex-1 gap-2 sm:max-w-xs">
          <input type="hidden" name="show" value={show} />
          <input name="q" defaultValue={q} placeholder="Название или артикул" className="h-10 w-full rounded-md border border-border px-3 text-sm" />
        </form>
        <Button asChild>
          <Link href="/seller/products/new">
            <Plus className="h-4 w-4" /> Добавить товар
          </Link>
        </Button>
      </div>

      {products.length === 0 ? (
        <Card className="p-10 text-center text-muted-foreground">Товаров нет</Card>
      ) : (
        <div className="space-y-2">
          {products.map((p) => (
            <Card key={p.id} className="grid gap-3 p-3 md:grid-cols-[56px_1fr_auto_auto] md:items-center">
              <div className="relative hidden h-14 w-14 overflow-hidden rounded bg-muted md:block">
                <Image src={p.images[0] ?? "/images/products/placeholder.svg"} alt="" fill className="object-cover" unoptimized />
              </div>
              <div className="min-w-0">
                <Link href={`/seller/products/${p.id}`} className="line-clamp-1 font-medium hover:text-primary">
                  {p.title}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {p.sku} · {p.category.name} · за {UNIT_LABELS[p.unit]}
                  {p._count.priceTiers > 0 && ` · ${p._count.priceTiers} опт. порог(а)`}
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <Badge variant={p.moderationStatus === "APPROVED" ? "success" : p.moderationStatus === "PENDING" ? "warning" : "danger"}>
                    {MODERATION_LABELS[p.moderationStatus]}
                  </Badge>
                  {p.moderationNote && <span className="text-xs text-red-700">{p.moderationNote}</span>}
                  {p.moderationStatus === "APPROVED" && p.isActive && (
                    <Link href={`/product/${p.slug}`} className="text-xs text-primary hover:underline">на витрине ↗</Link>
                  )}
                </div>
              </div>
              <QuickEdit id={p.id} basePrice={p.basePrice} stockQuantity={p.stockQuantity} unit={UNIT_LABELS[p.unit]} />
              <div className="flex gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/seller/products/${p.id}`}>Изменить</Link>
                </Button>
                <ArchiveToggle id={p.id} isActive={p.isActive} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
