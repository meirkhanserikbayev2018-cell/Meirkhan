"use client";

import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, MapPin, Trash2, Truck } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { groupCart } from "@/components/cart/group-cart";
import { QuantityStepper } from "@/components/cart/quantity-stepper";
import { useCartProducts } from "@/components/cart/use-cart-products";
import { Button } from "@/components/ui/button";
import { Alert, Card } from "@/components/ui/card";
import { UNIT_LABELS } from "@/lib/constants";
import { formatPrice, formatQty, formatVolume, formatWeight } from "@/lib/format";
import { nextTier, round } from "@/lib/pricing";
import { VEHICLE_LABELS } from "@/lib/vehicles";

export function CartView() {
  const { items, setQuantity, remove, removeMany, clear, ready } = useCart();
  const { products, loading } = useCartProducts();

  if (!ready || (loading && items.length > 0 && Object.keys(products).length === 0)) {
    return <p className="py-10 text-center text-muted-foreground">Загружаем корзину…</p>;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Корзина пуста</h1>
        <p className="text-muted-foreground">Добавьте материалы из каталога — мы посчитаем вес, объём и оптовые скидки.</p>
        <Button asChild>
          <Link href="/catalog">В каталог</Link>
        </Button>
      </div>
    );
  }

  const { groups, totals, missing } = groupCart(items, products);
  const savings = round(totals.baseAmount - totals.amount);
  const blocked = groups.some((g) => g.belowMinimum);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-bold">Корзина</h1>
        <button className="text-sm text-muted-foreground hover:text-red-600 cursor-pointer" onClick={clear}>
          Очистить
        </button>
      </div>

      {!loading && missing.length > 0 && (
        <Alert variant="warning" className="flex flex-wrap items-center justify-between gap-2">
          <span>Некоторые товары ({missing.length}) больше недоступны и не будут включены в заказ.</span>
          <Button size="sm" variant="outline" onClick={() => removeMany(missing.map((m) => m.productId))}>
            Убрать
          </Button>
        </Alert>
      )}

      {groups.length > 1 && (
        <Alert variant="info">
          В корзине товары от {groups.length} поставщиков — будет оформлено {groups.length} отдельных заказа, каждый
          поставщик отгружает свою часть.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {groups.map((g) => (
            <Card key={g.seller.id} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-zinc-50 px-4 py-3">
                <div>
                  <p className="font-semibold">{g.seller.companyName}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {g.seller.city}, {g.seller.warehouseAddress}
                  </p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold">{formatPrice(g.totals.amount)}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatWeight(g.totals.weightKg)} · {formatVolume(g.totals.volumeM3)}
                  </p>
                </div>
              </div>
              <ul className="divide-y divide-border">
                {g.lines.map((l) => {
                  const unit = UNIT_LABELS[l.product.unit];
                  const nt = nextTier(l.product, l.quantity);
                  return (
                    <li key={l.productId} className="grid grid-cols-[64px_1fr] gap-3 p-4 sm:grid-cols-[80px_1fr_auto]">
                      <Link href={`/product/${l.product.slug}`} className="relative aspect-square overflow-hidden rounded bg-muted">
                        <Image src={l.product.image ?? "/images/products/placeholder.svg"} alt="" fill className="object-cover" unoptimized />
                      </Link>
                      <div className="min-w-0 space-y-1">
                        <Link href={`/product/${l.product.slug}`} className="line-clamp-2 text-sm font-medium hover:text-primary">
                          {l.product.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          Арт. {l.product.sku} · кратность {formatQty(l.product.stepQuantity)} {unit}
                          {l.product.packageInfo ? ` (${l.product.packageInfo})` : ""}
                        </p>
                        <p className="text-sm">
                          {l.calc.unitPrice < l.product.basePrice && (
                            <span className="mr-1 text-xs text-muted-foreground line-through">
                              {formatPrice(l.product.basePrice)}
                            </span>
                          )}
                          <span className={l.calc.unitPrice < l.product.basePrice ? "font-medium text-green-700" : ""}>
                            {formatPrice(l.calc.unitPrice)}
                          </span>{" "}
                          / {unit}
                          {l.calc.unitPrice < l.product.basePrice && (
                            <span className="ml-1 text-xs text-green-700">оптовая цена</span>
                          )}
                        </p>
                        {nt && (
                          <p className="text-xs text-green-700">
                            Ещё {formatQty(round(nt.minQuantity - l.quantity, 3))} {unit} — и цена {formatPrice(nt.price)}
                          </p>
                        )}
                        {l.quantity > l.product.stockQuantity && (
                          <p className="text-xs text-amber-700">
                            {l.product.stockQuantity > 0
                              ? `В наличии ${formatQty(l.product.stockQuantity)} ${unit}, остальное под заказ`
                              : "Под заказ"}
                          </p>
                        )}
                      </div>
                      <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1 sm:flex-col sm:items-end">
                        <QuantityStepper
                          className="w-44"
                          value={l.quantity}
                          step={l.product.stepQuantity}
                          unitLabel={unit}
                          onChange={(q) => setQuantity(l.productId, q)}
                        />
                        <div className="text-right">
                          <p className="font-semibold">{formatPrice(l.calc.totalPrice)}</p>
                          <p className="text-xs text-muted-foreground">{formatWeight(l.calc.weightKg)}</p>
                        </div>
                        <button
                          className="text-muted-foreground hover:text-red-600 cursor-pointer"
                          onClick={() => remove(l.productId)}
                          aria-label="Удалить"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="space-y-2 border-t border-border px-4 py-3 text-sm">
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Truck className="h-4 w-4" />
                  Рекомендуемый транспорт: <b className="text-zinc-900">{VEHICLE_LABELS[g.vehicle.recommended]}</b>
                  <span className="hidden sm:inline">— {g.vehicle.reason.toLowerCase()}</span>
                </p>
                {g.vehicle.multipleTrips && (
                  <p className="flex items-center gap-2 text-amber-700">
                    <AlertTriangle className="h-4 w-4" /> Груз не помещается в одну машину — потребуется несколько рейсов.
                  </p>
                )}
                {g.belowMinimum && (
                  <Alert variant="warning">
                    Минимальная сумма заказа у поставщика — {formatPrice(g.seller.minOrderAmount)}. Добавьте товаров ещё
                    на {formatPrice(g.seller.minOrderAmount - g.totals.amount)}.
                  </Alert>
                )}
              </div>
            </Card>
          ))}
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <Card className="space-y-3 p-4">
            <h2 className="text-lg font-semibold">Итого</h2>
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Позиций</dt>
                <dd>{groups.reduce((s, g) => s + g.lines.length, 0)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Общий вес</dt>
                <dd>{formatWeight(totals.weightKg)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Общий объём</dt>
                <dd>{formatVolume(totals.volumeM3)}</dd>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-green-700">
                  <dt>Оптовая скидка</dt>
                  <dd>−{formatPrice(savings)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-border pt-2 text-base">
                <dt className="font-semibold">Товары</dt>
                <dd className="text-xl font-bold">{formatPrice(totals.amount)}</dd>
              </div>
            </dl>
            <p className="text-xs text-muted-foreground">Стоимость доставки рассчитывает поставщик после подтверждения заказа.</p>
            {blocked ? (
              <Button size="lg" className="w-full" disabled>
                Не набрана минимальная сумма
              </Button>
            ) : (
              <Button asChild size="lg" className="w-full">
                <Link href="/checkout">Оформить заказ</Link>
              </Button>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
