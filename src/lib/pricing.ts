/**
 * Чистые функции расчёта цен/кратности/логистики.
 * Используются и на клиенте (корзина), и на сервере (создание заказа) —
 * сервер всегда пересчитывает сам и не доверяет цене из браузера.
 */

export type Tier = { minQuantity: number; price: number };

export type PricingInput = {
  basePrice: number;
  priceTiers: Tier[];
  stepQuantity: number;
};

const EPS = 1e-6;

export function round(value: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round((value + Number.EPSILON) * f) / f;
}

/** Цена за единицу с учётом оптовых порогов: берётся тир с наибольшим minQuantity ≤ qty */
export function unitPriceFor(p: PricingInput, quantity: number): number {
  let price = p.basePrice;
  let best = -Infinity;
  for (const t of p.priceTiers) {
    if (quantity + EPS >= t.minQuantity && t.minQuantity > best) {
      best = t.minQuantity;
      price = t.price;
    }
  }
  return price;
}

/** Строки «шкалы» цен для отображения: 1–19 → 2500, 20–99 → 2300, 100+ → 2100 */
export function priceScale(p: PricingInput): { from: number; to: number | null; price: number }[] {
  const tiers = [...p.priceTiers].sort((a, b) => a.minQuantity - b.minQuantity);
  const rows: { from: number; to: number | null; price: number }[] = [];
  const firstFrom = p.stepQuantity;
  if (tiers.length === 0 || tiers[0].minQuantity > firstFrom + EPS) {
    rows.push({ from: firstFrom, to: tiers[0] ? prevStep(tiers[0].minQuantity, p.stepQuantity) : null, price: p.basePrice });
  }
  tiers.forEach((t, i) => {
    const next = tiers[i + 1];
    rows.push({ from: t.minQuantity, to: next ? prevStep(next.minQuantity, p.stepQuantity) : null, price: t.price });
  });
  return rows;
}

function prevStep(minQty: number, step: number) {
  // последнее допустимое кратное количество перед порогом
  const n = Math.ceil(minQty / step - EPS) - 1;
  return round(Math.max(n, 1) * step, 3);
}

/** Следующий оптовый порог (для подсказки «добавьте ещё N, чтобы цена стала X») */
export function nextTier(p: PricingInput, quantity: number): Tier | null {
  const tiers = [...p.priceTiers].sort((a, b) => a.minQuantity - b.minQuantity);
  return tiers.find((t) => t.minQuantity > quantity + EPS) ?? null;
}

export function isMultipleOfStep(quantity: number, step: number): boolean {
  if (step <= 0) return true;
  const ratio = quantity / step;
  return Math.abs(ratio - Math.round(ratio)) < 1e-6;
}

/** Приводит количество к ближайшему допустимому кратному (вверх), минимум — один шаг */
export function normalizeQuantity(quantity: number, step: number): number {
  if (!Number.isFinite(quantity) || quantity <= 0) return round(step, 3);
  if (step <= 0) return quantity;
  const n = Math.max(1, Math.ceil(quantity / step - 1e-6));
  return round(n * step, 3);
}

export type LineInput = PricingInput & { weightKg: number; volumeM3: number; quantity: number };

export function calcLine(l: LineInput) {
  const unitPrice = unitPriceFor(l, l.quantity);
  return {
    unitPrice,
    totalPrice: round(unitPrice * l.quantity),
    baseTotal: round(l.basePrice * l.quantity),
    weightKg: round(l.weightKg * l.quantity, 3),
    volumeM3: round(l.volumeM3 * l.quantity, 4),
  };
}

export function calcTotals(lines: LineInput[]) {
  return lines.reduce(
    (acc, l) => {
      const c = calcLine(l);
      acc.amount = round(acc.amount + c.totalPrice);
      acc.baseAmount = round(acc.baseAmount + c.baseTotal);
      acc.weightKg = round(acc.weightKg + c.weightKg, 3);
      acc.volumeM3 = round(acc.volumeM3 + c.volumeM3, 4);
      return acc;
    },
    { amount: 0, baseAmount: 0, weightKg: 0, volumeM3: 0 },
  );
}
