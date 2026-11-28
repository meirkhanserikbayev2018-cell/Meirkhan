import "server-only";
import { db } from "./db";
import type { CategoryOption } from "@/app/seller/products/product-form";

export async function getCategoryOptions(): Promise<CategoryOption[]> {
  const rows = await db.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    include: {
      children: {
        orderBy: { sortOrder: "asc" },
        include: { attributes: { orderBy: { sortOrder: "asc" }, select: { name: true, unit: true } } },
      },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    children: r.children.map((c) => ({ id: c.id, name: c.name, attributes: c.attributes })),
  }));
}
