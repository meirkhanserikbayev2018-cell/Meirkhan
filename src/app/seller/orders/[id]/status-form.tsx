"use client";

import type { OrderStatus } from "@prisma/client";
import { updateOrderBySeller } from "@/actions/orders";
import { ActionForm } from "@/components/dashboard/action-form";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { ORDER_STATUS_FLOW, ORDER_STATUS_LABELS } from "@/lib/constants";

export function StatusForm(props: {
  orderId: string;
  status: OrderStatus;
  sellerComment: string;
  deliveryCost: number | null;
  isDelivery: boolean;
}) {
  const options = [props.status, ...ORDER_STATUS_FLOW[props.status]];
  const final = ORDER_STATUS_FLOW[props.status].length === 0;
  return (
    <ActionForm action={updateOrderBySeller} className="space-y-4">
      {(pending) => (
        <>
          <input type="hidden" name="orderId" value={props.orderId} />
          <Field label="Статус">
            <Select name="status" defaultValue={props.status} disabled={final} key={props.status}>
              {options.map((s) => (
                <option key={s} value={s}>
                  {ORDER_STATUS_LABELS[s]}
                </option>
              ))}
            </Select>
            {final && <input type="hidden" name="status" value={props.status} />}
          </Field>
          {props.isDelivery && (
            <Field label="Стоимость доставки, ₸" hint="Покупатель увидит её в заказе">
              <Input name="deliveryCost" inputMode="decimal" defaultValue={props.deliveryCost ?? ""} />
            </Field>
          )}
          <Field label="Комментарий покупателю">
            <Textarea
              name="sellerComment"
              defaultValue={props.sellerComment}
              placeholder="Например: доставка 15 000 ₸, привезём завтра с 9 до 12"
            />
          </Field>
          <Button className="w-full" disabled={pending}>
            {pending ? "Сохраняем…" : "Сохранить"}
          </Button>
        </>
      )}
    </ActionForm>
  );
}
