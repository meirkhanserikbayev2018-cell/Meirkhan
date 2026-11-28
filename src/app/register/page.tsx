import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Регистрация" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; role?: string }>;
}) {
  const { next, role } = await searchParams;
  return (
    <div className="mx-auto max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Регистрация</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <RegisterForm next={next} initialRole={role === "seller" ? "seller" : "buyer"} />
          <p className="text-center text-sm">
            Уже есть аккаунт?{" "}
            <Link className="text-primary hover:underline" href="/login">
              Войти
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
