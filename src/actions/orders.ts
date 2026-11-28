"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser, requireSeller } from "@/lib/auth";
import { loadCartProducts } from "@/lib/cart-products";
import { ORDER_STATUS_FLOW, UNIT_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { formatPrice, formatQty } from "@/lib/format";
import { calcLine, isMultipleOfStep, round } from "@/lib/pricing";

const checkoutSchema = z
  .object({
    contactName: z.string().trim().min(2, "Укажите имя получателя"),
    contactPhone: z.string().trim().min(6, "Укажите телефон"),
    companyName: z.string().trim().max(200).optional(),
    taxId: z
      .string()
      .trim()
      .regex(/^(\d{12})?$/, "ИИН/БИН — 12 цифр")
      .optional(),
    deliveryType: z.enum(["pickup", "delivery"]),
    deliveryAddress: z.string().trim().max(500).optional(),
    vehicles: z.record(z.string(), z.enum(["GAZELLE", "FLATBED", "MANIPULATOR"])).default({}),
    paymentMethod: z.enum(["ON_RECEIPT", "INVOICE"]),
    comment: z.string().trim().max(1000).optional(),
    items: z
      .array(z.object({ productId: z.string(), quantity: z.number().positive() }))
      .min(1, "Корзина пуста")
      .max(200),
  })
  .superRefine((v, ctx) => {
    if (v.deliveryType === "delivery" && (!v.deliveryAddress || v.deliveryAddress.length < 5)) {
      ctx.addIssue({ code: "custom", path: ["deliveryAddress"], message: "Укажите адрес доставки" });
    }
  });

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutResult =
  | { ok: true; checkoutId: string; orderIds: string[] }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function createOrders(input: CheckoutInput): Promise<CheckoutResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Войдите, чтобы оформить заказ" };

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, error: parsed.error.issues[0].message, fieldErrors };
  }
  const d = parsed.data;

  // Склеиваем дубли позиций
  const qtyById = new Map<string, number>();
  for (const i of d.items) qtyById.set(i.productId, round((qtyById.get(i.productId) ?? 0) + i.quantity, 3));

  const products = await loadCartProducts([...qtyById.keys()]);
  const errors: string[] = [];
  for (const id of qtyById.keys()) {
    const p = products.find((x) => x.id === id);
    if (!p || !p.available) errors.push("Один из товаров больше недоступен — обновите корзину");
    else if (!isMultipleOfStep(qtyById.get(id)!, p.stepQuantity)) {
      errors.push(`«${p.title}»: количество должно быть кратно ${formatQty(p.stepQuantity)} ${UNIT_LABELS[p.unit]}`);
    }
  }
  if (errors.length) return { ok: false, error: errors[0] };

  // Группировка по поставщикам → один заказ на поставщика
  const bySeller = new Map<string, typeof products>();
  for (const p of products) bySeller.set(p.seller.id, [...(bySeller.get(p.seller.id) ?? []), p]);

  const drafts = [...bySeller.entries()].map(([sellerId, list]) => {
    const items = list.map((p) => {
      const quantity = qtyById.get(p.id)!;
      const c = calcLine({ ...p, quantity });
      return {
        productId: p.id,
        titleSnapshot: p.title,
        skuSnapshot: p.sku,
        unitSnapshot: p.unit,
        quantity,
        unitPrice: c.unitPrice,
        totalPrice: c.totalPrice,
        weightKg: c.weightKg,
        volumeM3: c.volumeM3,
      };
    });
    const totalAmount = round(items.reduce((s, i) => s + i.totalPrice, 0));
    return {
      seller: list[0].seller,
      sellerId,
      items,
      totalAmount,
      totalWeightKg: round(items.reduce((s, i) => s + i.weightKg, 0), 3),
      totalVolumeM3: round(items.reduce((s, i) => s + i.volumeM3, 0), 4),
    };
  });

  for (const dr of drafts) {
    if (dr.totalAmount < dr.seller.minOrderAmount) {
      return {
        ok: false,
        error: `Минимальная сумма заказа у «${dr.seller.companyName}» — ${formatPrice(dr.seller.minOrderAmount)}`,
      };
    }
  }

  const checkoutId = randomUUID();
  const orderIds = await db.$transaction(async (tx) => {
    const ids: string[] = [];
    for (const dr of drafts) {
      const itemsWithReserve = [];
      for (const it of dr.items) {
        // списываем со склада сколько есть, остальное — под заказ
        const fresh = await tx.product.findUniqueOrThrow({ where: { id: it.productId }, select: { stockQuantity: true } });
        const reserved = round(Math.min(it.quantity, Math.max(0, fresh.stockQuantity)), 3);
        await tx.product.update({
          where: { id: it.productId },
          data: { stockQuantity: { decrement: reserved }, salesCount: { increment: 1 } },
        });
        itemsWithReserve.push({ ...it, stockReserved: reserved });
      }
      const order = await tx.order.create({
        data: {
          checkoutId,
          buyerId: user.id,
          sellerId: dr.sellerId,
          contactName: d.contactName,
          contactPhone: d.contactPhone,
          companyName: d.companyName || null,
          taxId: d.taxId || null,
          deliveryType: d.deliveryType,
          deliveryAddress: d.deliveryType === "delivery" ? d.deliveryAddress : null,
          vehicleType: d.deliveryType === "delivery" ? (d.vehicles[dr.sellerId] ?? "FLATBED") : null,
          paymentMethod: d.paymentMethod,
          comment: d.comment || null,
          totalAmount: dr.totalAmount,
          totalWeightKg: dr.totalWeightKg,
          totalVolumeM3: dr.totalVolumeM3,
          items: { create: itemsWithReserve },
        },
      });
      ids.push(order.id);
    }
    return ids;
  });

  // Сохраняем телефон в профиль, если его не было
  if (!user.phone) await db.user.update({ where: { id: user.id }, data: { phone: d.contactPhone } });

  revalidatePath("/account/orders");
  revalidatePath("/seller/orders");
  return { ok: true, checkoutId, orderIds };
}

async function restoreStock(orderId: string) {
  const items = await db.orderItem.findMany({ where: { orderId, productId: { not: null }, stockReserved: { gt: 0 } } });
  await db.$transaction(
    items.map((i) =>
      db.product.update({ where: { id: i.productId! }, data: { stockQuantity: { increment: i.stockReserved } } }),
    ),
  );
}

/** Покупатель может отменить заказ, пока поставщик его не подтвердил */
export async function cancelOrderByBuyer(orderId: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Требуется вход" };
  const res = await db.order.updateMany({
    where: { id: orderId, buyerId: user.id, status: "NEW" },
    data: { status: "CANCELLED" },
  });
  if (res.count === 0) return { ok: false, error: "Заказ уже нельзя отменить" };
  await restoreStock(orderId);
  revalidatePath(`/account/orders/${orderId}`);
  revalidatePath("/account/orders");
  return { ok: true };
}

/** Позиции заказа для «Повторить заказ» — только то, что ещё продаётся */
export async function getRepeatItems(orderId: string) {
  const user = await getCurrentUser();
  if (!user) return { items: [], skipped: 0 };
  const order = await db.order.findFirst({
    where: { id: orderId, buyerId: user.id },
    include: { items: { include: { product: true } } },
  });
  if (!order) return { items: [], skipped: 0 };
  const items = order.items
    .filter((i) => i.product && i.product.isActive && i.product.moderationStatus === "APPROVED")
    .map((i) => ({ productId: i.productId!, quantity: i.quantity, step: i.product!.stepQuantity }));
  return { items, skipped: order.items.length - items.length };
}

const sellerUpdateSchema = z.object({
  orderId: z.string(),
  status: z.enum(["NEW", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"]),
  sellerComment: z.string().trim().max(1000).optional(),
  deliveryCost: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v.replace(/\s/g, "").replace(",", ".")) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0), "Некорректная стоимость доставки"),
});

export async function updateOrderBySeller(_: unknown, formData: FormData) {
  const { seller } = await requireSeller();
  const parsed = sellerUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const d = parsed.data;
  const order = await db.order.findFirst({ where: { id: d.orderId, sellerId: seller.id } });
  if (!order) return { ok: false, error: "Заказ не найден" };
  if (d.status !== order.status && !ORDER_STATUS_FLOW[order.status].includes(d.status)) {
    return { ok: false, error: "Недопустимый переход статуса" };
  }
  await db.order.update({
    where: { id: order.id },
    data: { status: d.status, sellerComment: d.sellerComment || null, deliveryCost: d.deliveryCost },
  });
  if (d.status === "CANCELLED" && order.status !== "CANCELLED") await restoreStock(order.id);
  revalidatePath(`/seller/orders/${order.id}`);
  revalidatePath("/seller/orders");
  return { ok: true, message: "Сохранено" };
}
