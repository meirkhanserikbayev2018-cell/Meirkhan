"use client";

import { useActionState, useState } from "react";
import { register } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function RegisterForm({ next, initialRole }: { next?: string; initialRole: "buyer" | "seller" }) {
  const [state, action, pending] = useActionState(register, undefined);
  const [role, setRole] = useState(initialRole);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <input type="hidden" name="role" value={role} />
      <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
        {(
          [
            ["buyer", "Покупатель"],
            ["seller", "Поставщик"],
          ] as const
        ).map(([r, label]) => (
          <button
            type="button"
            key={r}
            onClick={() => setRole(r)}
            className={cn(
              "rounded-md py-2 text-sm font-medium cursor-pointer",
              role === r ? "bg-white shadow-sm" : "text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {state?.error && <Alert variant="error">{state.error}</Alert>}
      <Field label="Имя" error={fe.name}>
        <Input name="name" required autoComplete="name" />
      </Field>
      <Field label="Email" error={fe.email}>
        <Input name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label="Телефон" error={fe.phone}>
        <Input name="phone" type="tel" required placeholder="+7 7__ ___ __ __" autoComplete="tel" />
      </Field>
      <Field label="Пароль" error={fe.password}>
        <Input name="password" type="password" required minLength={6} autoComplete="new-password" />
      </Field>
      {role === "seller" && (
        <div className="space-y-4 rounded-lg border border-dashed border-border p-3">
          <p className="text-sm font-medium">Данные компании</p>
          <Field label="Название компании" error={fe.companyName}>
            <Input name="companyName" placeholder="ТОО «…»" />
          </Field>
          <Field label="Город" error={fe.city}>
            <Input name="city" placeholder="Алматы" />
          </Field>
          <Field label="Адрес склада" error={fe.warehouseAddress}>
            <Input name="warehouseAddress" />
          </Field>
          <p className="text-xs text-muted-foreground">
            Товары непроверенных поставщиков попадают в каталог после модерации.
          </p>
        </div>
      )}
      <Button className="w-full" disabled={pending}>
        {pending ? "Создаём аккаунт…" : "Зарегистрироваться"}
      </Button>
    </form>
  );
}
