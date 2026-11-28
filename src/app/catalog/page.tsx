import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { CatalogFilters, SortSelect } from "@/components/catalog/catalog-filters";
import { ProductCard } from "@/components/catalog/product-card";
import { getCategoryTree, parseCatalogParams, searchProducts } from "@/lib/catalog";
import { cn } from "@/lib/utils";

type SP = Record<string, string | string[] | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }) {
  const p = parseCatalogParams(await searchParams);
  return { title: p.q ? `Поиск: ${p.q}` : "Каталог" };
}

function pageHref(sp: SP, page: number) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (k === "page" || v === undefined) continue;
    (Array.isArray(v) ? v : [v]).forEach((x) => u.append(k, x));
  }
  if (page > 1) u.set("page", String(page));
  return `/catalog?${u.toString()}`;
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const params = parseCatalogParams(sp);
  const [tree, result] = await Promise.all([getCategoryTree(), searchProducts(params)]);
  if (params.category && !result.scope) notFound();

  const title = params.q ? `Результаты поиска «${params.q}»` : (result.scope?.category.name ?? "Каталог стройматериалов");
  const catHref = (slug?: string) => {
    const u = new URLSearchParams();
    if (slug) u.set("category", slug);
    if (params.q) u.set("q", params.q);
    return `/catalog${u.size ? `?${u}` : ""}`;
  };

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-primary">Главная</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/catalog" className="hover:text-primary">Каталог</Link>
        {result.scope?.parent && (
          <>
            <ChevronRight className="h-3 w-3" />
            <Link href={catHref(result.scope.parent.slug)} className="hover:text-primary">{result.scope.parent.name}</Link>
          </>
        )}
        {result.scope && (
          <>
            <ChevronRight className="h-3 w-3" />
            <span className="text-zinc-900">{result.scope.category.name}</span>
          </>
        )}
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-muted-foreground">Найдено товаров: {result.total}</p>
        </div>
        <SortSelect value={params.sort} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="space-y-6">
          <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:block lg:space-y-3 lg:overflow-visible lg:px-0">
            <Link
              href={catHref()}
              className={cn(
                "shrink-0 rounded-full border border-border px-3 py-1 text-sm lg:block lg:rounded-none lg:border-0 lg:p-0 lg:font-semibold",
                !params.category && "border-primary text-primary",
              )}
            >
              Все категории
            </Link>
            {tree.map((top) => (
              <div key={top.id} className="contents lg:block lg:space-y-1">
                <Link
                  href={catHref(top.slug)}
                  className={cn(
                    "shrink-0 rounded-full border border-border px-3 py-1 text-sm lg:block lg:rounded-none lg:border-0 lg:p-0 lg:font-medium",
                    params.category === top.slug && "border-primary text-primary",
                  )}
                >
                  {top.name}
                </Link>
                {top.children.map((c) => (
                  <Link
                    key={c.id}
                    href={catHref(c.slug)}
                    className={cn(
                      "hidden text-sm text-muted-foreground hover:text-primary lg:flex lg:justify-between lg:pl-3",
                      params.category === c.slug && "font-medium text-primary",
                    )}
                  >
                    <span>{c.name}</span>
                    <span className="text-xs">{c._count.products}</span>
                  </Link>
                ))}
              </div>
            ))}
          </nav>
          {result.scope && result.scope.category && !result.scope.parent && (
            <div className="flex flex-wrap gap-2 lg:hidden">
              {tree
                .find((t) => t.slug === params.category)
                ?.children.map((c) => (
                  <Link key={c.id} href={catHref(c.slug)} className="rounded-md bg-muted px-3 py-1.5 text-sm">
                    {c.name}
                  </Link>
                ))}
            </div>
          )}
          <CatalogFilters facets={result.facets} hasCategory={!!params.category} />
        </div>

        <div>
          {result.items.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-10 text-center text-muted-foreground">
              Ничего не найдено. Попробуйте изменить запрос или сбросить фильтры.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {result.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
          {result.pages > 1 && (
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {Array.from({ length: result.pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={pageHref(sp, n)}
                  className={cn(
                    "flex h-9 min-w-9 items-center justify-center rounded-md border border-border px-2 text-sm",
                    n === params.page && "border-primary bg-primary text-white",
                  )}
                >
                  {n}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
