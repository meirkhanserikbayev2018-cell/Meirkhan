"use client";

import type { SellerProfile } from "@prisma/client";
import { ActionForm } from "@/components/dashboard/action-form";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";

export function ProfileForm({
  seller,
  action,
}: {
  seller: SellerProfile;
  action: (prev: unknown, fd: FormData) => Promise<{ ok: boolean; error?: string; message?: string }>;
}) {
  return (
    <ActionForm action={action} className="space-y-4">
      {(pending) => (
        <>
          <Field label="Название компании">
            <Input name="companyName" defaultValue={seller.companyName} required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Город">
              <Input name="city" defaultValue={seller.city} required />
            </Field>
            <Field label="Телефон">
              <Input name="phone" defaultValue={seller.phone ?? ""} />
            </Field>
          </div>
          <Field label="Адрес склада (для самовывоза)">
            <Input name="warehouseAddress" defaultValue={seller.warehouseAddress} required />
          </Field>
          <Field label="График работы склада">
            <Input name="workingHours" defaultValue={seller.workingHours ?? ""} placeholder="Пн–Пт 09:00–18:00" />
          </Field>
          <Field label="Минимальная сумма заказа, ₸" hint="0 — без ограничения">
            <Input name="minOrderAmount" type="number" min={0} step="any" defaultValue={seller.minOrderAmount} />
          </Field>
          <Field label="Описание">
            <Textarea name="description" defaultValue={seller.description ?? ""} rows={4} />
          </Field>
          <Button disabled={pending}>{pending ? "Сохраняем…" : "Сохранить"}</Button>
        </>
      )}
    </ActionForm>
  );
}
