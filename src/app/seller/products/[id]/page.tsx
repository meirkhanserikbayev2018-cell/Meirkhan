import { notFound } from "next/navigation";
import { requireSeller } from "@/lib/auth";
import { getCategoryOptions } from "@/lib/category-options";
import { db } from "@/lib/db";
import { ProductForm } from "../product-form";

export const metadata = { title: "Редактирование товара" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { seller } = await requireSeller();
  const { id } = await params;
  const [product, categories] = await Promise.all([
    db.product.findFirst({
      where: { id, sellerId: seller.id },
      include: { priceTiers: { orderBy: { minQuantity: "asc" } }, attributes: true },
    }),
    getCategoryOptions(),
  ]);
  if (!product) notFound();
  return (
    <div className="max-w-4xl space-y-4">
      <h2 className="text-lg font-semibold">Редактирование: {product.title}</h2>
      {!seller.isVerified && (
        <p className="text-sm text-amber-700">После сохранения товар повторно отправится на модерацию.</p>
      )}
      <ProductForm categories={categories} initial={product} />
    </div>
  );
}
