import Link from "next/link";
import { Calculator, Layers, Truck, Warehouse } from "lucide-react";
import { ProductCard } from "@/components/catalog/product-card";
import { Button } from "@/components/ui/button";
import { getCategoryTree, productCardInclude, publicProductWhere } from "@/lib/catalog";
import { db } from "@/lib/db";

const CATEGORY_IMAGES: Record<string, string> = {
  obshchestroitelnye: "/images/products/bag.svg",
  metalloprokat: "/images/products/rebar.svg",
  pilomaterialy: "/images/products/board.svg",
  otdelochnye: "/images/products/tile.svg",
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [tree, popular] = await Promise.all([
    getCategoryTree(),
    db.product.findMany({
      where: publicProductWhere(),
      orderBy: { salesCount: "desc" },
      take: 8,
      include: productCardInclude,
    }),
  ]);

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-zinc-900 px-5 py-8 text-white sm:px-10 sm:py-12">
        <h1 className="max-w-2xl text-2xl font-bold leading-tight sm:text-4xl">
          Стройматериалы от поставщиков — с оптовыми ценами и расчётом доставки
        </h1>
        <p className="mt-3 max-w-xl text-sm text-zinc-300 sm:text-base">
          Цемент, арматура, пиломатериалы и отделка со складов Алматы и Астаны. Корзина сама посчитает вес, объём и
          подскажет подходящий транспорт.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/catalog">Перейти в каталог</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-zinc-600 bg-transparent text-white hover:bg-zinc-800">
            <Link href="/register?role=seller">Стать поставщиком</Link>
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: Layers, title: "Оптовые цены", text: "Цена снижается автоматически при достижении порога" },
          { icon: Calculator, title: "Кратность", text: "Количество приводится к упаковке, мешку, хлысту" },
          { icon: Truck, title: "Вес и объём", text: "Подбор газели, бортового или манипулятора" },
          { icon: Warehouse, title: "Склады", text: "Самовывоз с адресом и графиком работы" },
        ].map((f) => (
          <div key={f.title} className="rounded-lg border border-border bg-white p-3 sm:p-4">
            <f.icon className="h-6 w-6 text-primary" />
            <p className="mt-2 text-sm font-semibold">{f.title}</p>
            <p className="text-xs text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Категории</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {tree.map((top) => (
            <div key={top.id} className="overflow-hidden rounded-lg border border-border bg-white">
              <Link href={`/catalog?category=${top.slug}`} className="flex items-center gap-3 p-3 hover:bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={CATEGORY_IMAGES[top.slug] ?? "/images/products/placeholder.svg"} alt="" className="h-12 w-16 rounded object-cover" />
                <span className="font-semibold">{top.name}</span>
              </Link>
              <ul className="space-y-1 px-3 pb-3 text-sm">
                {top.children.map((c) => (
                  <li key={c.id}>
                    <Link href={`/catalog?category=${c.slug}`} className="flex justify-between text-muted-foreground hover:text-primary">
                      <span>{c.name}</span>
                      <span>{c._count.products}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-bold">Популярные товары</h2>
          <Link href="/catalog" className="text-sm text-primary hover:underline">Все товары →</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {popular.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
