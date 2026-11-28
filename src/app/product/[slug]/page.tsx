import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, ChevronRight, Clock, MapPin, Package } from "lucide-react";
import { StockBadge } from "@/components/catalog/product-card";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSession } from "@/lib/auth";
import { UNIT_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatNumber, formatPrice, formatQty, formatVolume, formatWeight } from "@/lib/format";
import { priceScale } from "@/lib/pricing";
import { BuyPanel } from "./buy-panel";

async function getProduct(slug: string) {
  return db.product.findUnique({
    where: { slug },
    include: {
      priceTiers: { orderBy: { minQuantity: "asc" } },
      attributes: true,
      seller: true,
      category: { include: { parent: true, attributes: { orderBy: { sortOrder: "asc" } } } },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getProduct((await params).slug);
  return { title: p?.title ?? "Товар не найден", description: p?.description ?? undefined };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const session = await getSession();
  const isPublic = p.isActive && p.moderationStatus === "APPROVED";
  // неопубликованный товар видят только владелец и админ
  if (!isPublic && !(session?.role === "admin" || (session?.role === "seller" && session.userId === p.seller.userId))) {
    notFound();
  }

  const unit = UNIT_LABELS[p.unit];
  const scale = priceScale({ basePrice: p.basePrice, priceTiers: p.priceTiers, stepQuantity: p.stepQuantity });
  // характеристики в порядке справочника категории, затем остальные
  const order = new Map(p.category.attributes.map((a, i) => [a.name, i]));
  const attrs = [...p.attributes].sort((a, b) => (order.get(a.name) ?? 99) - (order.get(b.name) ?? 99));

  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link href="/catalog" className="hover:text-primary">Каталог</Link>
        {p.category.parent && (
          <>
            <ChevronRight className="h-3 w-3" />
            <Link href={`/catalog?category=${p.category.parent.slug}`} className="hover:text-primary">
              {p.category.parent.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3 w-3" />
        <Link href={`/catalog?category=${p.category.slug}`} className="hover:text-primary">{p.category.name}</Link>
      </nav>

      {!isPublic && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Товар не опубликован ({!p.isActive ? "в архиве" : p.moderationStatus === "PENDING" ? "на модерации" : "отклонён"}) —
          его видите только вы.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-muted">
                <Image src={p.images[0] ?? "/images/products/placeholder.svg"} alt={p.title} fill className="object-cover" unoptimized priority />
              </div>
              {p.images.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {p.images.slice(1, 5).map((src) => (
                    <div key={src} className="relative aspect-square overflow-hidden rounded border border-border">
                      <Image src={src} alt="" fill className="object-cover" unoptimized />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-3">
              <h1 className="text-xl font-bold leading-tight sm:text-2xl">{p.title}</h1>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>Арт. {p.sku}</span>
                {p.brand && <span>· {p.brand}</span>}
                <StockBadge stock={p.stockQuantity} />
              </div>
              <p className="text-3xl font-bold">
                {formatPrice(p.basePrice)} <span className="text-base font-normal text-muted-foreground">/ {unit}</span>
              </p>
              <ul className="space-y-1 text-sm">
                <li className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  Кратность: {formatQty(p.stepQuantity)} {unit}
                  {p.packageInfo && <span className="text-muted-foreground">({p.packageInfo})</span>}
                </li>
                <li className="text-muted-foreground">
                  Остаток: {p.stockQuantity > 0 ? `${formatQty(p.stockQuantity)} ${unit}` : "нет на складе, под заказ"}
                </li>
                <li className="text-muted-foreground">
                  1 {unit}: {formatWeight(p.weightKg)}, {formatVolume(p.volumeM3)}
                </li>
              </ul>
              {p.description && <p className="text-sm leading-relaxed text-zinc-700">{p.description}</p>}
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Оптовые цены</CardTitle>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="py-2 font-normal">Количество, {unit}</th>
                    <th className="py-2 text-right font-normal">Цена за {unit}</th>
                    <th className="py-2 text-right font-normal">Скидка</th>
                  </tr>
                </thead>
                <tbody>
                  {scale.map((r) => (
                    <tr key={r.from} className="border-b border-border last:border-0">
                      <td className="py-2">
                        {r.to === null ? `от ${formatQty(r.from)}` : `${formatQty(r.from)} – ${formatQty(r.to)}`}
                      </td>
                      <td className="py-2 text-right font-medium">{formatPrice(r.price)}</td>
                      <td className="py-2 text-right text-green-700">
                        {r.price < p.basePrice ? `−${formatNumber((1 - r.price / p.basePrice) * 100, 1)}%` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Характеристики</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border text-sm">
                {attrs.map((a) => (
                  <div key={a.id} className="grid grid-cols-2 gap-4 py-2">
                    <dt className="text-muted-foreground">{a.name}</dt>
                    <dd>
                      {a.value}
                      {a.unit ? ` ${a.unit}` : ""}
                    </dd>
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-4 py-2">
                  <dt className="text-muted-foreground">Единица продажи</dt>
                  <dd>{unit}</dd>
                </div>
                <div className="grid grid-cols-2 gap-4 py-2">
                  <dt className="text-muted-foreground">Вес единицы</dt>
                  <dd>{formatNumber(p.weightKg)} кг</dd>
                </div>
                <div className="grid grid-cols-2 gap-4 py-2">
                  <dt className="text-muted-foreground">Объём единицы</dt>
                  <dd>{formatNumber(p.volumeM3, 4)} м³</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          {isPublic && (
            <BuyPanel
              productId={p.id}
              unitLabel={unit}
              step={p.stepQuantity}
              basePrice={p.basePrice}
              tiers={p.priceTiers.map((t) => ({ minQuantity: t.minQuantity, price: t.price }))}
              weightKg={p.weightKg}
              volumeM3={p.volumeM3}
              stock={p.stockQuantity}
            />
          )}
          <Card>
            <CardContent className="space-y-2 pt-4 text-sm sm:pt-5">
              <p className="flex items-center gap-1 font-semibold">
                {p.seller.companyName}
                {p.seller.isVerified && <BadgeCheck className="h-4 w-4 text-green-600" aria-label="Проверенный поставщик" />}
              </p>
              {p.seller.isVerified && <Badge variant="success">Проверенный поставщик</Badge>}
              <p className="flex gap-2 text-muted-foreground">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {p.seller.warehouseAddress}
              </p>
              {p.seller.workingHours && (
                <p className="flex gap-2 text-muted-foreground">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0" /> {p.seller.workingHours}
                </p>
              )}
              {p.seller.minOrderAmount > 0 && (
                <p className="text-muted-foreground">Минимальный заказ: {formatPrice(p.seller.minOrderAmount)}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
