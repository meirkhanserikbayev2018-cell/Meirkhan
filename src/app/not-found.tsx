import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-3xl font-bold">404</h1>
      <p className="mt-2 text-muted-foreground">Страница не найдена</p>
      <Button asChild className="mt-6">
        <Link href="/catalog">В каталог</Link>
      </Button>
    </div>
  );
}
