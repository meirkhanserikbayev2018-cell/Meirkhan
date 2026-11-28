import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { Badge, Card } from "@/components/ui/card";
import type { ProductCardData } from "@/lib/catalog";
import { UNIT_LABELS } from "@/lib/constants";
import { formatPrice } from "@/lib/format";
import { QuickAddButton } from "./quick-add-button";

export function StockBadge({ stock }: { stock: number }) {
  return stock > 0 ? <Badge variant="success">В наличии</Badge> : <Badge variant="warning">Под заказ</Badge>;
}

export function ProductCard({ product: p }: { product: ProductCardData }) {
  const unit = UNIT_LABELS[p.unit];
  const minTier = p.priceTiers.length ? Math.min(...p.priceTiers.map((t) => t.price)) : null;
  return (
    <Card className="flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <Link href={`/product/${p.slug}`} className="relative block aspect-[4/3] bg-muted">
        <Image
          src={p.images[0] ?? "/images/products/placeholder.svg"}
          alt={p.title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover"
          unoptimized
        />
        <div className="absolute left-2 top-2">
          <StockBadge stock={p.stockQuantity} />
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <Link href={`/product/${p.slug}`} className="line-clamp-2 text-sm font-medium leading-snug hover:text-primary">
          {p.title}
        </Link>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3 w-3 shrink-0" />
          <span className="truncate">
            {p.seller.city} · {p.seller.companyName}
          </span>
        </p>
        <div className="mt-auto">
          <p className="text-lg font-bold leading-tight">
            {formatPrice(p.basePrice)} <span className="text-sm font-normal text-muted-foreground">/ {unit}</span>
          </p>
          {minTier !== null && (
            <p className="text-xs text-green-700">опт от {formatPrice(minTier)} / {unit}</p>
          )}
          {p.packageInfo && <p className="text-xs text-muted-foreground">{p.packageInfo}</p>}
        </div>
        <QuickAddButton productId={p.id} step={p.stepQuantity} />
      </div>
    </Card>
  );
}
