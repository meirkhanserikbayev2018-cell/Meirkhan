import { DashNav } from "@/components/dashboard/dash-nav";
import { requireRole } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("admin");
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Администрирование</h1>
      <DashNav
        items={[
          { href: "/admin", label: "Обзор", exact: true },
          { href: "/admin/products", label: "Модерация товаров" },
          { href: "/admin/sellers", label: "Поставщики" },
          { href: "/admin/categories", label: "Категории и характеристики" },
          { href: "/admin/orders", label: "Все заказы" },
        ]}
      />
      {children}
    </div>
  );
}
