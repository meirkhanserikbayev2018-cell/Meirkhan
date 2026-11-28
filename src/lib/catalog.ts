import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";

export const PAGE_SIZE = 24;

export type SortKey = "popular" | "price_asc" | "price_desc" | "new";

export type CatalogParams = {
  category?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  brands: string[];
  cities: string[];
  /** name → допустимые значения */
  attrs: Record<string, string[]>;
  sort: SortKey;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

const arr = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]).filter(Boolean);
const num = (v: string | string[] | undefined) => {
  const s = Array.isArray(v) ? v[0] : v;
  if (!s) return undefined;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
};

/** attr=Название|Значение (повторяемый параметр) */
export function parseCatalogParams(sp: RawParams): CatalogParams {
  const attrs: Record<string, string[]> = {};
  for (const raw of arr(sp.attr)) {
    const i = raw.indexOf("|");
    if (i <= 0) continue;
    const name = raw.slice(0, i);
    (attrs[name] ??= []).push(raw.slice(i + 1));
  }
  const sort = (Array.isArray(sp.sort) ? sp.sort[0] : sp.sort) as SortKey;
  return {
    category: (Array.isArray(sp.category) ? sp.category[0] : sp.category) || undefined,
    q: ((Array.isArray(sp.q) ? sp.q[0] : sp.q) || "").trim() || undefined,
    minPrice: num(sp.minPrice),
    maxPrice: num(sp.maxPrice),
    inStock: sp.inStock === "1",
    brands: arr(sp.brand),
    cities: arr(sp.city),
    attrs,
    sort: ["popular", "price_asc", "price_desc", "new"].includes(sort) ? sort : "popular",
    page: Math.max(1, Math.floor(num(sp.page) ?? 1)),
  };
}

export async function getCategoryTree() {
  return db.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    include: {
      children: {
        orderBy: { sortOrder: "asc" },
        include: { _count: { select: { products: { where: publicProductWhere() } } } },
      },
    },
  });
}

export function publicProductWhere(): Prisma.ProductWhereInput {
  return { isActive: true, moderationStatus: "APPROVED" };
}

/** id категории и всех её потомков (дерево неглубокое — достаточно двух уровней, но делаем рекурсивно) */
export async function categoryWithDescendants(slug: string) {
  const all = await db.category.findMany({ select: { id: true, slug: true, parentId: true, name: true } });
  const root = all.find((c) => c.slug === slug);
  if (!root) return null;
  const ids = [root.id];
  for (let i = 0; i < ids.length; i++) {
    for (const c of all) if (c.parentId === ids[i]) ids.push(c.id);
  }
  const parent = root.parentId ? all.find((c) => c.id === root.parentId) ?? null : null;
  return { category: root, parent, ids };
}

function searchWhere(q: string): Prisma.ProductWhereInput {
  // каждое слово запроса должно встретиться в названии, артикуле, бренде или характеристиках
  const words = q.split(/\s+/).filter(Boolean).slice(0, 6);
  return {
    AND: words.map((w) => ({
      OR: [
        { title: { contains: w, mode: "insensitive" } },
        { sku: { contains: w, mode: "insensitive" } },
        { brand: { contains: w, mode: "insensitive" } },
        { attributes: { some: { value: { contains: w, mode: "insensitive" } } } },
      ],
    })),
  };
}

export async function searchProducts(p: CatalogParams) {
  const scope = p.category ? await categoryWithDescendants(p.category) : null;

  const base: Prisma.ProductWhereInput = {
    ...publicProductWhere(),
    ...(scope ? { categoryId: { in: scope.ids } } : {}),
    ...(p.q ? searchWhere(p.q) : {}),
  };

  const where: Prisma.ProductWhereInput = {
    AND: [
      base,
      p.minPrice !== undefined ? { basePrice: { gte: p.minPrice } } : {},
      p.maxPrice !== undefined ? { basePrice: { lte: p.maxPrice } } : {},
      p.inStock ? { stockQuantity: { gt: 0 } } : {},
      p.brands.length ? { brand: { in: p.brands } } : {},
      p.cities.length ? { seller: { city: { in: p.cities } } } : {},
      ...Object.entries(p.attrs).map(([name, values]) => ({
        attributes: { some: { name, value: { in: values } } },
      })),
    ],
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    p.sort === "price_asc"
      ? [{ basePrice: "asc" }]
      : p.sort === "price_desc"
        ? [{ basePrice: "desc" }]
        : p.sort === "new"
          ? [{ createdAt: "desc" }]
          : [{ salesCount: "desc" }];

  const [total, items, facets] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy: [...orderBy, { id: "asc" }],
      skip: (p.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: productCardInclude,
    }),
    getFacets(base, scope?.ids),
  ]);

  return { total, items, facets, scope, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export const productCardInclude = {
  priceTiers: { orderBy: { minQuantity: "asc" } },
  seller: { select: { companyName: true, city: true, isVerified: true } },
} satisfies Prisma.ProductInclude;

export type ProductCardData = Prisma.ProductGetPayload<{ include: typeof productCardInclude }>;

/** Значения фильтров считаются по «базовой» выборке (категория + поиск), без учёта самих фильтров */
async function getFacets(base: Prisma.ProductWhereInput, categoryIds?: string[]) {
  const [brandRows, cityRows, priceAgg, attrDefs] = await Promise.all([
    db.product.groupBy({ by: ["brand"], where: { ...base, brand: { not: null } }, _count: true, orderBy: { brand: "asc" } }),
    db.sellerProfile.findMany({
      where: { products: { some: base } },
      select: { city: true },
      distinct: ["city"],
      orderBy: { city: "asc" },
    }),
    db.product.aggregate({ where: base, _min: { basePrice: true }, _max: { basePrice: true } }),
    categoryIds
      ? db.categoryAttribute.findMany({
          where: { categoryId: { in: categoryIds }, isFilterable: true },
          orderBy: { sortOrder: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const attrNames = [...new Set(attrDefs.map((a) => a.name))];
  const attrValues = attrNames.length
    ? await db.productAttribute.groupBy({
        by: ["name", "value"],
        where: { name: { in: attrNames }, product: base },
        _count: true,
        orderBy: { value: "asc" },
      })
    : [];

  const attributes = attrNames
    .map((name) => ({
      name,
      unit: attrDefs.find((a) => a.name === name)?.unit ?? null,
      values: attrValues
        .filter((v) => v.name === name)
        .map((v) => ({ value: v.value, count: v._count }))
        .sort((a, b) => a.value.localeCompare(b.value, "ru", { numeric: true })),
    }))
    .filter((a) => a.values.length > 0);

  return {
    brands: brandRows.map((b) => ({ value: b.brand!, count: b._count })),
    cities: cityRows.map((c) => c.city),
    price: { min: priceAgg._min.basePrice ?? 0, max: priceAgg._max.basePrice ?? 0 },
    attributes,
  };
}

export type Facets = Awaited<ReturnType<typeof getFacets>>;
