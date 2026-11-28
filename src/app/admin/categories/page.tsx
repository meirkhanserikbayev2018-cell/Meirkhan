import { addCategoryAttribute, createCategory } from "@/actions/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { AttributeChip, CategoryActions, CreateCategoryForm, AddAttributeForm } from "./category-forms";

export const metadata = { title: "Категории" };

export default async function AdminCategories() {
  const tree = await db.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: { select: { products: true, children: true } },
      children: {
        orderBy: { sortOrder: "asc" },
        include: { attributes: { orderBy: { sortOrder: "asc" } }, _count: { select: { products: true, children: true } } },
      },
    },
  });
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        {tree.map((top) => (
          <Card key={top.id}>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>{top.name} <span className="text-xs font-normal text-muted-foreground">/{top.slug}</span></CardTitle>
              <CategoryActions id={top.id} name={top.name} deletable={!top._count.children && !top._count.products} />
            </CardHeader>
            <CardContent className="space-y-3">
              {top.children.map((c) => (
                <div key={c.id} className="space-y-2 rounded-md border border-border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">
                      {c.name} <span className="text-xs font-normal text-muted-foreground">/{c.slug} · {c._count.products} товаров</span>
                    </p>
                    <CategoryActions id={c.id} name={c.name} deletable={!c._count.children && !c._count.products} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {c.attributes.map((a) => (
                      <AttributeChip key={a.id} id={a.id} name={a.name} unit={a.unit} isFilterable={a.isFilterable} />
                    ))}
                  </div>
                  <AddAttributeForm categoryId={c.id} action={addCategoryAttribute} />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="lg:sticky lg:top-20 lg:self-start">
        <CardHeader>
          <CardTitle>Новая категория</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateCategoryForm parents={tree.map((t) => ({ id: t.id, name: t.name }))} action={createCategory} />
        </CardContent>
      </Card>
    </div>
  );
}
