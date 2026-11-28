"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertTriangle, Clock, MapPin } from "lucide-react";
import type { PaymentMethod, VehicleType } from "@prisma/client";
import { createOrders } from "@/actions/orders";
import { useCart } from "@/components/cart/cart-provider";
import { groupCart } from "@/components/cart/group-cart";
import { useCartProducts } from "@/components/cart/use-cart-products";
import { Button } from "@/components/ui/button";
import { Alert, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { PAYMENT_LABELS, UNIT_LABELS } from "@/lib/constants";
import { formatPrice, formatQty, formatVolume, formatWeight } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fitsVehicle, VEHICLES } from "@/lib/vehicles";

function Choice({
  checked,
  onSelect,
  title,
  subtitle,
  badge,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-start gap-3 rounded-md border p-3 text-left text-sm cursor-pointer",
        checked ? "border-primary bg-orange-50 ring-1 ring-primary" : "border-border bg-white hover:bg-muted",
      )}
    >
      <span
        className={cn(
          "mt-0.5 h-4 w-4 shrink-0 rounded-full border-2",
          checked ? "border-primary bg-primary shadow-[inset_0_0_0_2px_white]" : "border-zinc-300",
        )}
      />
      <span className="flex-1">
        <span className="flex flex-wrap items-center gap-2 font-medium">
          {title} {badge}
        </span>
        {subtitle && <span className="block text-xs text-muted-foreground">{subtitle}</span>}
      </span>
    </button>
  );
}

export function CheckoutForm({ defaults }: { defaults: { name: string; phone: string } }) {
  const router = useRouter();
  const { items, ready, clear } = useCart();
  const { products, loading } = useCartProducts();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [contactName, setContactName] = useState(defaults.name);
  const [contactPhone, setContactPhone] = useState(defaults.phone);
  const [isCompany, setIsCompany] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [deliveryType, setDeliveryType] = useState<"pickup" | "delivery">("delivery");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [vehicles, setVehicles] = useState<Record<string, VehicleType>>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("ON_RECEIPT");
  const [comment, setComment] = useState("");

  if (!ready || loading) return <p className="py-10 text-center text-muted-foreground">Загружаем корзину…</p>;

  const { groups, totals } = groupCart(items, products);
  if (groups.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="mb-4 text-muted-foreground">Корзина пуста.</p>
        <Button asChild>
          <Link href="/catalog">В каталог</Link>
        </Button>
      </div>
    );
  }

  const vehicleFor = (sellerId: string, recommended: VehicleType) => vehicles[sellerId] ?? recommended;

  const submit = () => {
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const res = await createOrders({
        contactName,
        contactPhone,
        companyName: isCompany ? companyName : undefined,
        taxId: isCompany ? taxId.replace(/\s/g, "") : undefined,
        deliveryType,
        deliveryAddress,
        vehicles: Object.fromEntries(groups.map((g) => [g.seller.id, vehicleFor(g.seller.id, g.vehicle.recommended)])),
        paymentMethod,
        comment,
        items: groups.flatMap((g) => g.lines.map((l) => ({ productId: l.productId, quantity: l.quantity }))),
      });
      if (res.ok) {
        clear();
        router.push(`/account/orders?created=${res.orderIds.length}`);
      } else {
        setError(res.error);
        setFieldErrors(res.fieldErrors ?? {});
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Оформление заказа</h1>
      {error && <Alert variant="error">{error}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>1. Получатель</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Имя" error={fieldErrors.contactName}>
                <Input value={contactName} onChange={(e) => setContactName(e.target.value)} autoComplete="name" />
              </Field>
              <Field label="Телефон" error={fieldErrors.contactPhone}>
                <Input type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} autoComplete="tel" />
              </Field>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" className="h-4 w-4 accent-[var(--color-primary)]" checked={isCompany} onChange={(e) => setIsCompany(e.target.checked)} />
                Покупаю как юрлицо / ИП
              </label>
              {isCompany && (
                <>
                  <Field label="Компания">
                    <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="ТОО «…»" />
                  </Field>
                  <Field label="БИН / ИИН" error={fieldErrors.taxId} hint="12 цифр">
                    <Input inputMode="numeric" value={taxId} onChange={(e) => setTaxId(e.target.value)} maxLength={14} />
                  </Field>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. Способ получения</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <Choice checked={deliveryType === "delivery"} onSelect={() => setDeliveryType("delivery")} title="Доставка" subtitle="Стоимость уточнит поставщик" />
                <Choice checked={deliveryType === "pickup"} onSelect={() => setDeliveryType("pickup")} title="Самовывоз" subtitle="Со склада поставщика" />
              </div>

              {deliveryType === "delivery" && (
                <Field label="Адрес доставки" error={fieldErrors.deliveryAddress}>
                  <Input value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Город, улица, дом / участок" />
                </Field>
              )}

              {groups.map((g) => (
                <div key={g.seller.id} className="space-y-2 rounded-md border border-border p-3">
                  <div className="flex flex-wrap justify-between gap-2 text-sm">
                    <span className="font-semibold">{g.seller.companyName}</span>
                    <span className="text-muted-foreground">
                      {formatWeight(g.totals.weightKg)} · {formatVolume(g.totals.volumeM3)}
                    </span>
                  </div>
                  {deliveryType === "pickup" ? (
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p className="flex gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {g.seller.warehouseAddress}
                      </p>
                      {g.seller.workingHours && (
                        <p className="flex gap-2">
                          <Clock className="mt-0.5 h-4 w-4 shrink-0" /> {g.seller.workingHours}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">Транспорт и разгрузка:</p>
                      <div className="grid gap-2 sm:grid-cols-3">
                        {VEHICLES.map((v) => {
                          const fits = fitsVehicle(v.type, g.totals.weightKg, g.totals.volumeM3);
                          return (
                            <Choice
                              key={v.type}
                              checked={vehicleFor(g.seller.id, g.vehicle.recommended) === v.type}
                              onSelect={() => setVehicles((prev) => ({ ...prev, [g.seller.id]: v.type }))}
                              title={v.label}
                              subtitle={v.note}
                              badge={
                                g.vehicle.recommended === v.type ? (
                                  <span className="rounded bg-green-100 px-1.5 text-[10px] font-semibold uppercase text-green-800">
                                    рекомендуем
                                  </span>
                                ) : !fits ? (
                                  <span className="rounded bg-zinc-100 px-1.5 text-[10px] text-zinc-600">не вместит</span>
                                ) : null
                              }
                            />
                          );
                        })}
                      </div>
                      <p className="text-xs text-muted-foreground">{g.vehicle.reason}</p>
                      {g.vehicle.multipleTrips && (
                        <p className="flex items-center gap-1 text-xs text-amber-700">
                          <AlertTriangle className="h-3 w-3" /> Потребуется несколько рейсов
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>3. Оплата</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2">
              {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) => (
                <Choice
                  key={m}
                  checked={paymentMethod === m}
                  onSelect={() => setPaymentMethod(m)}
                  title={PAYMENT_LABELS[m]}
                  subtitle={m === "INVOICE" ? "Поставщик выставит счёт на компанию" : "Наличными или картой курьеру / на складе"}
                />
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>4. Комментарий</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Условия подъезда, пропуск на объект, удобное время доставки…"
                maxLength={1000}
              />
            </CardContent>
          </Card>
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <Card className="space-y-3 p-4">
            <h2 className="text-lg font-semibold">Ваш заказ</h2>
            {groups.map((g) => (
              <div key={g.seller.id} className="space-y-1 border-b border-border pb-3 text-sm">
                <p className="font-medium">{g.seller.companyName}</p>
                {g.lines.map((l) => (
                  <div key={l.productId} className="flex justify-between gap-2 text-muted-foreground">
                    <span className="line-clamp-1">
                      {l.product.title} × {formatQty(l.quantity)} {UNIT_LABELS[l.product.unit]}
                    </span>
                    <span className="shrink-0 text-zinc-900">{formatPrice(l.calc.totalPrice)}</span>
                  </div>
                ))}
              </div>
            ))}
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Вес / объём</dt>
                <dd>
                  {formatWeight(totals.weightKg)} · {formatVolume(totals.volumeM3)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Заказов будет создано</dt>
                <dd>{groups.length}</dd>
              </div>
              <div className="flex justify-between pt-2 text-base">
                <dt className="font-semibold">Итого за товары</dt>
                <dd className="text-xl font-bold">{formatPrice(totals.amount)}</dd>
              </div>
            </dl>
            <Button size="lg" className="w-full" onClick={submit} disabled={pending || groups.some((g) => g.belowMinimum)}>
              {pending ? "Оформляем…" : "Подтвердить заказ"}
            </Button>
            {groups.some((g) => g.belowMinimum) && (
              <p className="text-xs text-red-600">
                Не набрана минимальная сумма у поставщика — <Link href="/cart" className="underline">вернуться в корзину</Link>
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
