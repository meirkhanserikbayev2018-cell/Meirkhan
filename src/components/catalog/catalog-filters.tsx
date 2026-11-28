"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Facets } from "@/lib/catalog";
import { cn } from "@/lib/utils";

function CheckList({
  title,
  options,
  param,
  selected,
  onToggle,
}: {
  title: string;
  options: { value: string; label: string; count?: number }[];
  param: string;
  selected: string[];
  onToggle: (param: string, value: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  if (options.length === 0) return null;
  const visible = expanded ? options : options.slice(0, 6);
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-semibold">{title}</legend>
      {visible.map((o) => (
        <label key={o.value} className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--color-primary)]"
            checked={selected.includes(o.value)}
            onChange={() => onToggle(param, o.value)}
          />
          <span className="flex-1">{o.label}</span>
          {o.count !== undefined && <span className="text-xs text-muted-foreground">{o.count}</span>}
        </label>
      ))}
      {options.length > 6 && (
        <button type="button" className="text-xs text-primary cursor-pointer" onClick={() => setExpanded(!expanded)}>
          {expanded ? "Свернуть" : `Показать все (${options.length})`}
        </button>
      )}
    </fieldset>
  );
}

export function CatalogFilters({ facets, hasCategory }: { facets: Facets; hasCategory: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [minPrice, setMinPrice] = useState(sp.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(sp.get("maxPrice") ?? "");

  const push = (next: URLSearchParams) => {
    next.delete("page");
    startTransition(() => router.push(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  const toggle = (param: string, value: string) => {
    const next = new URLSearchParams(sp.toString());
    const all = next.getAll(param);
    next.delete(param);
    const updated = all.includes(value) ? all.filter((v) => v !== value) : [...all, value];
    updated.forEach((v) => next.append(param, v));
    push(next);
  };

  const applyPrice = () => {
    const next = new URLSearchParams(sp.toString());
    if (minPrice) next.set("minPrice", minPrice);
    else next.delete("minPrice");
    if (maxPrice) next.set("maxPrice", maxPrice);
    else next.delete("maxPrice");
    push(next);
  };

  const reset = () => {
    const next = new URLSearchParams();
    for (const k of ["category", "q", "sort"]) {
      const v = sp.get(k);
      if (v) next.set(k, v);
    }
    setMinPrice("");
    setMaxPrice("");
    push(next);
  };

  const activeCount =
    sp.getAll("brand").length +
    sp.getAll("city").length +
    sp.getAll("attr").length +
    (sp.get("inStock") ? 1 : 0) +
    (sp.get("minPrice") || sp.get("maxPrice") ? 1 : 0);

  const attrSelected = sp.getAll("attr");

  const body = (
    <div className={cn("space-y-6", pending && "opacity-60")}>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Цена за единицу, ₸</legend>
        <div className="flex items-center gap-2">
          <Input
            inputMode="numeric"
            placeholder={`от ${Math.floor(facets.price.min)}`}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value.replace(/[^\d]/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && applyPrice()}
          />
          <span className="text-muted-foreground">—</span>
          <Input
            inputMode="numeric"
            placeholder={`до ${Math.ceil(facets.price.max)}`}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value.replace(/[^\d]/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && applyPrice()}
          />
        </div>
        <Button type="button" size="sm" variant="outline" className="w-full" onClick={applyPrice}>
          Применить
        </Button>
      </fieldset>

      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          className="h-4 w-4 accent-[var(--color-primary)]"
          checked={sp.get("inStock") === "1"}
          onChange={() => {
            const next = new URLSearchParams(sp.toString());
            if (next.get("inStock")) next.delete("inStock");
            else next.set("inStock", "1");
            push(next);
          }}
        />
        Только в наличии
      </label>

      {facets.attributes.map((a) => (
        <CheckList
          key={a.name}
          title={a.unit ? `${a.name}, ${a.unit}` : a.name}
          param="attr"
          options={a.values.map((v) => ({ value: `${a.name}|${v.value}`, label: v.value, count: v.count }))}
          selected={attrSelected}
          onToggle={toggle}
        />
      ))}
      {!hasCategory && (
        <p className="rounded-md bg-muted p-2 text-xs text-muted-foreground">
          Выберите категорию, чтобы фильтровать по техническим характеристикам (марка, диаметр, толщина…).
        </p>
      )}

      <CheckList
        title="Бренд / производитель"
        param="brand"
        options={facets.brands.map((b) => ({ value: b.value, label: b.value, count: b.count }))}
        selected={sp.getAll("brand")}
        onToggle={toggle}
      />
      <CheckList
        title="Город склада"
        param="city"
        options={facets.cities.map((c) => ({ value: c, label: c }))}
        selected={sp.getAll("city")}
        onToggle={toggle}
      />

      {activeCount > 0 && (
        <Button type="button" variant="ghost" size="sm" className="w-full" onClick={reset}>
          <X className="h-4 w-4" /> Сбросить фильтры
        </Button>
      )}
    </div>
  );

  return (
    <>
      <Button type="button" variant="outline" className="w-full lg:hidden" onClick={() => setOpen(true)}>
        <SlidersHorizontal className="h-4 w-4" /> Фильтры {activeCount > 0 && `(${activeCount})`}
      </Button>
      <aside className="hidden lg:block">{body}</aside>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative ml-auto flex h-full w-[88%] max-w-sm flex-col bg-white">
            <div className="flex items-center justify-between border-b border-border p-4">
              <span className="font-semibold">Фильтры</span>
              <button className="cursor-pointer" onClick={() => setOpen(false)} aria-label="Закрыть">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{body}</div>
            <div className="border-t border-border p-4">
              <Button className="w-full" onClick={() => setOpen(false)}>
                Показать товары
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  return (
    <select
      aria-label="Сортировка"
      className="h-10 rounded-md border border-border bg-white px-3 text-sm"
      value={value}
      onChange={(e) => {
        const next = new URLSearchParams(sp.toString());
        next.set("sort", e.target.value);
        next.delete("page");
        router.push(`${pathname}?${next.toString()}`, { scroll: false });
      }}
    >
      <option value="popular">По популярности</option>
      <option value="price_asc">Сначала дешевле</option>
      <option value="price_desc">Сначала дороже</option>
      <option value="new">Новинки</option>
    </select>
  );
}
