"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { isMultipleOfStep, normalizeQuantity, round } from "@/lib/pricing";
import { formatQty } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Ввод количества с учётом кратности. Свободный ввод допускается,
 * при потере фокуса значение округляется вверх до кратного шагу — с пояснением.
 */
export function QuantityStepper({
  value,
  step,
  unitLabel,
  onChange,
  className,
}: {
  value: number;
  step: number;
  unitLabel: string;
  onChange: (v: number) => void;
  className?: string;
}) {
  const [text, setText] = useState(formatQty(value));
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => setText(formatQty(value)), [value]);

  const commit = (raw: string) => {
    const parsed = Number(raw.replace(/\s/g, "").replace(",", "."));
    const normalized = normalizeQuantity(parsed, step);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setNotice(`Минимум — ${formatQty(step)} ${unitLabel}`);
    } else if (!isMultipleOfStep(parsed, step)) {
      setNotice(`Округлено до кратного ${formatQty(step)} ${unitLabel}`);
    } else {
      setNotice(null);
    }
    setText(formatQty(normalized));
    onChange(normalized);
  };

  const bump = (dir: 1 | -1) => {
    setNotice(null);
    const next = round(value + dir * step, 3);
    onChange(next < step ? step : next);
  };

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex h-10 items-stretch overflow-hidden rounded-md border border-border bg-white">
        <button type="button" className="px-3 hover:bg-muted cursor-pointer" onClick={() => bump(-1)} aria-label="Уменьшить">
          <Minus className="h-4 w-4" />
        </button>
        <input
          inputMode="decimal"
          className="w-20 min-w-0 flex-1 border-x border-border text-center text-base outline-none sm:text-sm"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
          aria-label={`Количество, ${unitLabel}`}
        />
        <span className="flex items-center px-2 text-xs text-muted-foreground">{unitLabel}</span>
        <button type="button" className="border-l border-border px-3 hover:bg-muted cursor-pointer" onClick={() => bump(1)} aria-label="Увеличить">
          <Plus className="h-4 w-4" />
        </button>
      </div>
      {notice && <p className="text-xs text-amber-700">{notice}</p>}
    </div>
  );
}
