"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";
import type { Unit } from "@prisma/client";
import { saveProduct, type ProductInput } from "@/actions/seller";
import { Button } from "@/components/ui/button";
import { Alert, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { UNIT_LABELS, UNITS } from "@/lib/constants";
import { formatPrice, formatQty, formatVolume, formatWeight } from "@/lib/format";
import { priceScale } from "@/lib/pricing";

export type CategoryOption = {
  id: string;
  name: string;
  children: { id: string; name: string; attributes: { name: string; unit: string | null }[] }[];
};

type Initial = {
  id: string;
  categoryId: string;
  sku: string;
  title: string;
  brand: string | null;
  description: string | null;
  images: string[];
  unit: Unit;
  stepQuantity: number;
  packageInfo: string | null;
  basePrice: number;
  stockQuantity: number;
  weightKg: number;
  volumeM3: number;
  priceTiers: { minQuantity: number; price: number }[];
  attributes: { name: string; value: string; unit: string | null }[];
};

type AttrRow = { name: string; value: string; unit: string; preset: boolean };

const toNum = (s: string) => Number(String(s).replace(/\s/g, "").replace(",", "."));

function presetAttrs(categories: CategoryOption[], categoryId: string) {
  return categories.flatMap((c) => c.children).find((c) => c.id === categoryId)?.attributes ?? [];
}

function mergeAttrs(current: AttrRow[], presets: { name: string; unit: string | null }[]): AttrRow[] {
  const byName = new Map(current.map((a) => [a.name, a]));
  const rows: AttrRow[] = presets.map((p) => ({
    name: p.name,
    unit: byName.get(p.name)?.unit || p.unit || "",
    value: byName.get(p.name)?.value ?? "",
    preset: true,
  }));
  const presetNames = new Set(presets.map((p) => p.name));
  // пользовательские (не из справочника) характеристики сохраняем, если у них есть значение
  for (const a of current) if (!presetNames.has(a.name) && (a.value || !a.preset)) rows.push({ ...a, preset: false });
  return rows;
}

export function ProductForm({ categories, initial }: { categories: CategoryOption[]; initial?: Initial }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fe, setFe] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const firstCat = initial?.categoryId ?? categories[0]?.children[0]?.id ?? "";
  const [categoryId, setCategoryId] = useState(firstCat);
  const [f, setF] = useState({
    sku: initial?.sku ?? "",
    title: initial?.title ?? "",
    brand: initial?.brand ?? "",
    description: initial?.description ?? "",
    unit: (initial?.unit ?? "PIECE") as Unit,
    stepQuantity: String(initial?.stepQuantity ?? 1),
    packageInfo: initial?.packageInfo ?? "",
    basePrice: initial ? String(initial.basePrice) : "",
    stockQuantity: String(initial?.stockQuantity ?? 0),
    weightKg: initial ? String(initial.weightKg) : "",
    volumeM3: initial ? String(initial.volumeM3) : "",
  });
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [tiers, setTiers] = useState(
    (initial?.priceTiers ?? []).map((t) => ({ minQuantity: String(t.minQuantity), price: String(t.price) })),
  );
  const [attrs, setAttrs] = useState<AttrRow[]>(() =>
    mergeAttrs(
      (initial?.attributes ?? []).map((a) => ({ name: a.name, value: a.value, unit: a.unit ?? "", preset: false })),
      presetAttrs(categories, firstCat),
    ),
  );

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));
  const unit = UNIT_LABELS[f.unit];

  const onCategory = (id: string) => {
    setCategoryId(id);
    setAttrs((prev) => mergeAttrs(prev, presetAttrs(categories, id)));
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setError(null);
    try {
      for (const file of Array.from(files).slice(0, 8 - images.length)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/uploads", { method: "POST", body: fd });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Ошибка загрузки");
        setImages((prev) => [...prev, json.url]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка загрузки");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const step = toNum(f.stepQuantity) || 1;
  const base = toNum(f.basePrice) || 0;
  const parsedTiers = tiers
    .map((t) => ({ minQuantity: toNum(t.minQuantity), price: toNum(t.price) }))
    .filter((t) => t.minQuantity > 0 && t.price > 0);
  const preview = base > 0 ? priceScale({ basePrice: base, priceTiers: parsedTiers, stepQuantity: step }) : [];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFe({});
    const payload: ProductInput = {
      id: initial?.id,
      categoryId,
      sku: f.sku,
      title: f.title,
      brand: f.brand,
      description: f.description,
      images,
      unit: f.unit,
      stepQuantity: toNum(f.stepQuantity),
      packageInfo: f.packageInfo,
      basePrice: toNum(f.basePrice),
      stockQuantity: toNum(f.stockQuantity),
      weightKg: toNum(f.weightKg),
      volumeM3: toNum(f.volumeM3),
      tiers: parsedTiers,
      attributes: attrs.map((a) => ({ name: a.name, value: a.value, unit: a.unit })),
    };
    start(async () => {
      const res = await saveProduct(payload);
      if (res.ok) {
        router.push(`/seller/products${res.moderated ? "?moderated=1" : ""}`);
        router.refresh();
      } else {
        setError(res.error);
        setFe(res.fieldErrors ?? {});
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Основное</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Название" error={fe.title} className="sm:col-span-2">
            <Input value={f.title} onChange={set("title")} placeholder="Цемент М500 Д0, 50 кг" required />
          </Field>
          <Field label="Категория" error={fe.categoryId}>
            <Select value={categoryId} onChange={(e) => onCategory(e.target.value)}>
              {categories.map((c) => (
                <optgroup key={c.id} label={c.name}>
                  {c.children.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </Field>
          <Field label="Артикул (SKU)" error={fe.sku}>
            <Input value={f.sku} onChange={set("sku")} required />
          </Field>
          <Field label="Бренд / производитель">
            <Input value={f.brand} onChange={set("brand")} />
          </Field>
          <Field label="Остаток на складе" error={fe.stockQuantity} hint={`в единицах продажи (${unit}); 0 — «Под заказ»`}>
            <Input value={f.stockQuantity} onChange={set("stockQuantity")} inputMode="decimal" />
          </Field>
          <Field label="Описание" className="sm:col-span-2">
            <Textarea value={f.description} onChange={set("description")} rows={3} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Фото</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {images.map((src, i) => (
              <div key={src} className="relative h-24 w-24 overflow-hidden rounded border border-border bg-muted">
                <Image src={src} alt="" fill className="object-cover" unoptimized />
                <button
                  type="button"
                  onClick={() => setImages(images.filter((x) => x !== src))}
                  className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 cursor-pointer"
                  aria-label="Удалить фото"
                >
                  <X className="h-3 w-3" />
                </button>
                {i === 0 && <span className="absolute bottom-0 left-0 right-0 bg-black/60 text-center text-[10px] text-white">главное</span>}
              </div>
            ))}
            {images.length < 8 && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded border border-dashed border-border text-xs text-muted-foreground hover:bg-muted cursor-pointer"
              >
                <ImagePlus className="h-5 w-5" />
                {uploading ? "Загрузка…" : "Добавить"}
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">JPG, PNG, WEBP до 5 МБ, не более 8 фото.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Единица продажи, кратность и логистика</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Единица измерения">
            <Select value={f.unit} onChange={set("unit")}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {UNIT_LABELS[u]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={`Кратность заказа, ${unit}`} error={fe.stepQuantity} hint="Например, 1.44 для упаковки плитки">
            <Input value={f.stepQuantity} onChange={set("stepQuantity")} inputMode="decimal" />
          </Field>
          <Field label="Пояснение к кратности" hint="«1 упаковка = 1,44 м² (4 шт)»">
            <Input value={f.packageInfo} onChange={set("packageInfo")} />
          </Field>
          <Field label={`Вес 1 ${unit}, кг`} error={fe.weightKg}>
            <Input value={f.weightKg} onChange={set("weightKg")} inputMode="decimal" required />
          </Field>
          <Field label={`Объём 1 ${unit}, м³`} error={fe.volumeM3}>
            <Input value={f.volumeM3} onChange={set("volumeM3")} inputMode="decimal" required />
          </Field>
          <div className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
            Минимальная партия ({formatQty(step)} {unit}): {formatWeight(step * (toNum(f.weightKg) || 0))},{" "}
            {formatVolume(step * (toNum(f.volumeM3) || 0))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Цены</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label={`Базовая (розничная) цена за ${unit}, ₸`} error={fe.basePrice} className="max-w-xs">
            <Input value={f.basePrice} onChange={set("basePrice")} inputMode="decimal" required />
          </Field>
          <div className="space-y-2">
            <p className="text-sm font-medium">Оптовые пороги</p>
            {fe.tiers && <p className="text-xs text-red-600">{fe.tiers}</p>}
            {tiers.map((t, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">от</span>
                <Input
                  className="w-28"
                  value={t.minQuantity}
                  inputMode="decimal"
                  onChange={(e) => setTiers(tiers.map((x, j) => (j === i ? { ...x, minQuantity: e.target.value } : x)))}
                />
                <span className="text-sm text-muted-foreground">{unit} —</span>
                <Input
                  className="w-32"
                  value={t.price}
                  inputMode="decimal"
                  onChange={(e) => setTiers(tiers.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))}
                />
                <span className="text-sm text-muted-foreground">₸</span>
                <button type="button" onClick={() => setTiers(tiers.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-red-600 cursor-pointer" aria-label="Удалить порог">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setTiers([...tiers, { minQuantity: "", price: "" }])}>
              <Plus className="h-4 w-4" /> Добавить порог
            </Button>
          </div>
          {preview.length > 0 && (
            <div className="rounded-md bg-muted p-3 text-sm">
              <p className="mb-1 text-xs text-muted-foreground">Так шкалу увидит покупатель:</p>
              {preview.map((r) => (
                <p key={r.from}>
                  {r.to === null ? `от ${formatQty(r.from)}` : `${formatQty(r.from)}–${formatQty(r.to)}`} {unit} —{" "}
                  <b>{formatPrice(r.price)}</b>
                </p>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Характеристики</CardTitle>
          <p className="text-xs text-muted-foreground">Поля из справочника категории используются в фильтрах каталога.</p>
        </CardHeader>
        <CardContent className="space-y-2">
          {attrs.map((a, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_70px_24px] items-center gap-2">
              <Input
                value={a.name}
                readOnly={a.preset}
                className={a.preset ? "bg-muted font-medium text-zinc-700" : undefined}
                placeholder="Название"
                onChange={(e) => setAttrs(attrs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
              />
              <Input
                value={a.value}
                placeholder="Значение"
                onChange={(e) => setAttrs(attrs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
              />
              <Input
                value={a.unit}
                placeholder="ед."
                onChange={(e) => setAttrs(attrs.map((x, j) => (j === i ? { ...x, unit: e.target.value } : x)))}
              />
              {!a.preset ? (
                <button type="button" onClick={() => setAttrs(attrs.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-red-600 cursor-pointer" aria-label="Удалить">
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setAttrs([...attrs, { name: "", value: "", unit: "", preset: false }])}>
            <Plus className="h-4 w-4" /> Своя характеристика
          </Button>
        </CardContent>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex gap-2 border-t border-border bg-white/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <Button size="lg" disabled={pending || uploading}>
          {pending ? "Сохраняем…" : initial ? "Сохранить изменения" : "Создать товар"}
        </Button>
        <Button type="button" size="lg" variant="ghost" onClick={() => router.back()}>
          Отмена
        </Button>
      </div>
    </form>
  );
}
