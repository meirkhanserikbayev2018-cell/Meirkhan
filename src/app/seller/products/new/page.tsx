import { getCategoryOptions } from "@/lib/category-options";
import { ProductForm } from "../product-form";

export const metadata = { title: "Новый товар" };

export default async function NewProductPage() {
  const categories = await getCategoryOptions();
  return (
    <div className="max-w-4xl space-y-4">
      <h2 className="text-lg font-semibold">Новый товар</h2>
      <ProductForm categories={categories} />
    </div>
  );
}
