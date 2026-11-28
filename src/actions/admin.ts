"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugify } from "@/lib/utils";

const admin = () => requireRole("admin");

export async function createCategory(_: unknown, fd: FormData) {
  await admin();
  const p = z
    .object({ name: z.string().trim().min(2, "Укажите название"), slug: z.string().trim().optional(), parentId: z.string().optional() })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const slug = slugify(p.data.slug || p.data.name);
  if (!slug) return { ok: false, error: "Некорректный slug" };
  if (await db.category.findUnique({ where: { slug } })) return { ok: false, error: `Slug «${slug}» занят` };
  await db.category.create({ data: { name: p.data.name, slug, parentId: p.data.parentId || null } });
  revalidatePath("/admin/categories");
  return { ok: true, message: "Категория создана" };
}

export async function renameCategory(id: string, name: string) {
  await admin();
  if (name.trim().length < 2) return;
  await db.category.update({ where: { id }, data: { name: name.trim() } });
  revalidatePath("/admin/categories");
}

export async function deleteCategory(id: string) {
  await admin();
  const c = await db.category.findUnique({ where: { id }, include: { _count: { select: { children: true, products: true } } } });
  if (!c) return { ok: false, error: "Не найдена" };
  if (c._count.children || c._count.products) return { ok: false, error: "Нельзя удалить: есть подкатегории или товары" };
  await db.category.delete({ where: { id } });
  revalidatePath("/admin/categories");
  return { ok: true };
}

export async function addCategoryAttribute(_: unknown, fd: FormData) {
  await admin();
  const p = z
    .object({ categoryId: z.string(), name: z.string().trim().min(1, "Укажите название"), unit: z.string().trim().optional() })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const exists = await db.categoryAttribute.findUnique({ where: { categoryId_name: { categoryId: p.data.categoryId, name: p.data.name } } });
  if (exists) return { ok: false, error: "Такая характеристика уже есть" };
  const count = await db.categoryAttribute.count({ where: { categoryId: p.data.categoryId } });
  await db.categoryAttribute.create({ data: { ...p.data, unit: p.data.unit || null, sortOrder: count } });
  revalidatePath("/admin/categories");
  return { ok: true };
}

export async function toggleAttributeFilterable(id: string, isFilterable: boolean) {
  await admin();
  await db.categoryAttribute.update({ where: { id }, data: { isFilterable } });
  revalidatePath("/admin/categories");
}

export async function deleteCategoryAttribute(id: string) {
  await admin();
  await db.categoryAttribute.delete({ where: { id } });
  revalidatePath("/admin/categories");
}

export async function moderateProduct(id: string, status: "APPROVED" | "REJECTED", note?: string) {
  await admin();
  await db.product.update({ where: { id }, data: { moderationStatus: status, moderationNote: status === "REJECTED" ? note || null : null } });
  revalidatePath("/admin/products");
  revalidatePath("/catalog");
}

export async function setSellerVerified(id: string, isVerified: boolean) {
  await admin();
  await db.sellerProfile.update({ where: { id }, data: { isVerified } });
  revalidatePath("/admin/sellers");
}
