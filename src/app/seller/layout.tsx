import { BadgeCheck } from "lucide-react";
import { DashNav } from "@/components/dashboard/dash-nav";
import { Badge } from "@/components/ui/card";
import { requireSeller } from "@/lib/auth";

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const { seller } = await requireSeller();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-bold">{seller.companyName}</h1>
        {seller.isVerified ? (
          <Badge variant="success">
            <BadgeCheck className="mr-1 h-3 w-3" /> Проверен
          </Badge>
        ) : (
          <Badge variant="warning">Не проверен — товары проходят модерацию</Badge>
        )}
      </div>
      <DashNav
        items={[
          { href: "/seller", label: "Обзор", exact: true },
          { href: "/seller/orders", label: "Заказы" },
          { href: "/seller/products", label: "Товары" },
          { href: "/seller/profile", label: "Профиль компании" },
        ]}
      />
      {children}
    </div>
  );
}
