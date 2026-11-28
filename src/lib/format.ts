const money = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 3 });

export function formatPrice(value: number): string {
  return `${money.format(Math.round(value))} ₸`;
}

export function formatNumber(value: number, digits = 3): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: digits }).format(value);
}

export function formatQty(value: number): string {
  return num.format(value);
}

/** Вес: до 1000 кг — в кг, далее в тоннах */
export function formatWeight(kg: number): string {
  if (kg >= 1000) return `${formatNumber(kg / 1000, 2)} т`;
  return `${formatNumber(kg, 1)} кг`;
}

export function formatVolume(m3: number): string {
  return `${formatNumber(m3, 3)} м³`;
}

export function formatDate(d: Date | string): string {
  return new Date(d).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatOrderNumber(n: number): string {
  return `SM-${String(n).padStart(6, "0")}`;
}
