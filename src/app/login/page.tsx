import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const metadata = { title: "Вход" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto max-w-md space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Вход</CardTitle>
          <p className="text-sm text-muted-foreground">Войдите, чтобы оформить заказ или управлять товарами.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <LoginForm next={next} />
          <p className="text-center text-sm">
            Нет аккаунта?{" "}
            <Link className="text-primary hover:underline" href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>
              Зарегистрироваться
            </Link>
          </p>
        </CardContent>
      </Card>
      <Card className="bg-zinc-50">
        <CardContent className="space-y-1 pt-4 text-xs text-muted-foreground sm:pt-5">
          <p className="font-medium text-zinc-700">Тестовые аккаунты:</p>
          <p>Покупатель: buyer@example.kz / buyer123</p>
          <p>Поставщик: stroybaza@example.kz / seller123 (также metall@, les@)</p>
          <p>Администратор: admin@stroymarket.kz / admin123</p>
        </CardContent>
      </Card>
    </div>
  );
}
