"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSeller } from "@/lib/auth";
import { db } from "@/lib/db";
import { isMultipleOfStep, round } from "@/lib/pricing";
import { slugify } from "@/lib/utils";

const num = (msg: string) =>
  z.coerce.number({ error: msg }).refine((v) => Number.isFinite(v), msg);

const profileSchema = z.object({
  companyName: z.string().trim().min(2, "Укажите название"),
  city: z.string().trim().min(2, "Укажите город"),
  warehouseAddress: z.string().trim().min(5, "Укажите адрес склада"),
  workingHours: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(50).optional(),
  description: z.string().trim().max(2000).optional(),
  minOrderAmount: num("Некорректная сумма").pipe(z.number().min(0)),
});

export async function updateSellerProfile(_: unknown, formData: FormData) {
  const { seller } = await requireSeller();
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  await db.sellerProfile.update({ where: { id: seller.id }, data: parsed.data });
  revalidatePath("/seller", "layout");
  return { ok: true, message: "Профиль сохранён" };
}

const productSchema = z
  .object({
    id: z.string().optional(),
    categoryId: z.string().min(1, "Выберите категорию"),
    sku: z.string().trim().min(1, "Укажите артикул").max(64),
    title: z.string().trim().min(3, "Укажите название").max(200),
    brand: z.string().trim().max(100).optional(),
    description: z.string().trim().max(5000).optional(),
    images: z.array(z.string().max(500)).max(8),
    unit: z.enum(["PIECE", "M2", "M3", "LM", "KG", "T", "BAG", "PACK", "PALLET"]),
    stepQuantity: z.number().positive("Кратность должна быть больше 0"),
    packageInfo: z.string().trim().max(200).optional(),
    basePrice: z.number().positive("Цена должна быть больше 0"),
    stockQuantity: z.number().min(0, "Остаток не может быть отрицательным"),
    weightKg: z.number().min(0, "Укажите вес"),
    volumeM3: z.number().min(0, "Укажите объём"),
    tiers: z.array(z.object({ minQuantity: z.number().positive(), price: z.number().positive() })).max(10),
    attributes: z
      .array(z.object({ name: z.string().trim().max(100), value: z.string().trim().max(200), unit: z.string().trim().max(20).optional() }))
      .max(40),
  })
  .superRefine((v, ctx) => {
    const seen = new Set<number>();
    for (const t of v.tiers) {
      if (t.minQuantity <= v.stepQuantity) {
        ctx.addIssue({ code: "custom", path: ["tiers"], message: "Порог оптовой цены должен быть больше кратности" });
      }
      if (!isMultipleOfStep(t.minQuantity, v.stepQuantity)) {
        ctx.addIssue({ code: "custom", path: ["tiers"], message: "Порог оптовой цены должен быть кратен шагу заказа" });
      }
      if (seen.has(t.minQuantity)) ctx.addIssue({ code: "custom", path: ["tiers"], message: "Пороги не должны повторяться" });
      seen.add(t.minQuantity);
    }
    if (v.weightKg <= 0) ctx.addIssue({ code: "custom", path: ["weightKg"], message: "Вес единицы нужен для расчёта логистики" });
  });

export type ProductInput = z.input<typeof productSchema>;

export async function saveProduct(input: ProductInput) {
  const { seller } = await requireSeller();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false as const, error: parsed.error.issues[0].message, fieldErrors };
  }
  const d = parsed.data;
  const category = await db.category.findUnique({ where: { id: d.categoryId } });
  if (!category) return { ok: false as const, error: "Категория не найдена" };

  const existing = d.id ? await db.product.findFirst({ where: { id: d.id, sellerId: seller.id } }) : null;
  if (d.id && !existing) return { ok: false as const, error: "Товар не найден" };

  const skuClash = await db.product.findFirst({ where: { sellerId: seller.id, sku: d.sku, NOT: d.id ? { id: d.id } : undefined } });
  if (skuClash) return { ok: false as const, error: "Товар с таким артикулом уже есть", fieldErrors: { sku: "Артикул занят" } };

  const data = {
    categoryId: d.categoryId,
    sku: d.sku,
    title: d.title,
    brand: d.brand || null,
    description: d.description || null,
    images: d.images.filter((s) => s.startsWith("/")),
    unit: d.unit,
    stepQuantity: round(d.stepQuantity, 4),
    packageInfo: d.packageInfo || null,
    basePrice: d.basePrice,
    stockQuantity: d.stockQuantity,
    weightKg: d.weightKg,
    volumeM3: d.volumeM3,
    // товары проверенных поставщиков публикуются сразу, остальные — после модерации
    moderationStatus: seller.isVerified ? ("APPROVED" as const) : ("PENDING" as const),
    moderationNote: null,
  };
  const tiers = [...d.tiers].sort((a, b) => a.minQuantity - b.minQuantity);
  const attributes = d.attributes.filter((a) => a.name && a.value).map((a) => ({ ...a, unit: a.unit || null }));

  let id: string;
  if (existing) {
    await db.$transaction([
      db.priceTier.deleteMany({ where: { productId: existing.id } }),
      db.productAttribute.deleteMany({ where: { productId: existing.id } }),
      db.product.update({
        where: { id: existing.id },
        data: { ...data, priceTiers: { create: tiers }, attributes: { create: attributes } },
      }),
    ]);
    id = existing.id;
  } else {
    const slug = `${slugify(d.title) || "product"}-${randomBytes(3).toString("hex")}`;
    const p = await db.product.create({
      data: { ...data, sellerId: seller.id, slug, priceTiers: { create: tiers }, attributes: { create: attributes } },
    });
    id = p.id;
  }
  revalidatePath("/seller/products");
  revalidatePath("/catalog");
  return { ok: true as const, id, moderated: !seller.isVerified };
}

export async function quickUpdateProduct(_: unknown, formData: FormData) {
  const { seller } = await requireSeller();
  const parsed = z
    .object({
      id: z.string(),
      basePrice: num("Некорректная цена").pipe(z.number().positive("Цена должна быть больше 0")),
      stockQuantity: num("Некорректный остаток").pipe(z.number().min(0, "Остаток ≥ 0")),
    })
    .safeParse({
      id: formData.get("id"),
      basePrice: String(formData.get("basePrice") ?? "").replace(/\s/g, "").replace(",", "."),
      stockQuantity: String(formData.get("stockQuantity") ?? "").replace(/\s/g, "").replace(",", "."),
    });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const res = await db.product.updateMany({
    where: { id: parsed.data.id, sellerId: seller.id },
    data: { basePrice: parsed.data.basePrice, stockQuantity: parsed.data.stockQuantity },
  });
  if (!res.count) return { ok: false, error: "Товар не найден" };
  revalidatePath("/seller/products");
  return { ok: true, message: "✓" };
}

export async function setProductActive(id: string, isActive: boolean) {
  const { seller } = await requireSeller();
  await db.product.updateMany({ where: { id, sellerId: seller.id }, data: { isActive } });
  revalidatePath("/seller/products");
  revalidatePath("/catalog");
}
