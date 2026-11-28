"use client";

import Link from "next/link";
import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { QuantityStepper } from "@/components/cart/quantity-stepper";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/card";
import { formatPrice, formatQty, formatVolume, formatWeight } from "@/lib/format";
import { calcLine, nextTier, round, type Tier } from "@/lib/pricing";

export function BuyPanel(props: {
  productId: string;
  unitLabel: string;
  step: number;
  basePrice: number;
  tiers: Tier[];
  weightKg: number;
  volumeM3: number;
  stock: number;
}) {
  const { add, items } = useCart();
  const [qty, setQty] = useState(props.step);
  const [added, setAdded] = useState(false);
  const input = { ...props, priceTiers: props.tiers, stepQuantity: props.step, quantity: qty };
  const line = calcLine(input);
  const nt = nextTier(input, qty);
  const inCart = items.find((i) => i.productId === props.productId);

  return (
    <div className="space-y-3 rounded-lg border border-border bg-white p-4">
      <QuantityStepper value={qty} step={props.step} unitLabel={props.unitLabel} onChange={setQty} />
      <dl className="grid grid-cols-2 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Цена за {props.unitLabel}</dt>
        <dd className="text-right font-medium">
          {line.unitPrice < props.basePrice && (
            <span className="mr-1 text-xs text-muted-foreground line-through">{formatPrice(props.basePrice)}</span>
          )}
          {formatPrice(line.unitPrice)}
        </dd>
        <dt className="text-muted-foreground">Вес</dt>
        <dd className="text-right">{formatWeight(line.weightKg)}</dd>
        <dt className="text-muted-foreground">Объём</dt>
        <dd className="text-right">{formatVolume(line.volumeM3)}</dd>
        <dt className="pt-2 font-semibold">Итого</dt>
        <dd className="pt-2 text-right text-xl font-bold">{formatPrice(line.totalPrice)}</dd>
      </dl>
      {nt && (
        <p className="rounded-md bg-green-50 px-3 py-2 text-xs text-green-800">
          Добавьте ещё {formatQty(round(nt.minQuantity - qty, 3))} {props.unitLabel} — цена станет{" "}
          <b>{formatPrice(nt.price)}</b> за {props.unitLabel}
        </p>
      )}
      {qty > props.stock && (
        <Alert variant="warning" className="text-xs">
          {props.stock > 0
            ? `На складе ${formatQty(props.stock)} ${props.unitLabel}, остальное — под заказ.`
            : "Товар под заказ — срок поставки уточнит поставщик."}
        </Alert>
      )}
      <Button
        size="lg"
        className="w-full"
        onClick={() => {
          add(props.productId, qty, props.step);
          setAdded(true);
        }}
      >
        <ShoppingCart className="h-5 w-5" /> Добавить в корзину
      </Button>
      {(added || inCart) && (
        <p className="text-center text-sm">
          {inCart && `В корзине: ${formatQty(inCart.quantity)} ${props.unitLabel}. `}
          <Link href="/cart" className="text-primary hover:underline">Перейти в корзину →</Link>
        </p>
      )}
    </div>
  );
}
