"use client";

import { useTransition } from "react";
import { Filter, Pencil, Trash2, X } from "lucide-react";
import { deleteCategory, deleteCategoryAttribute, renameCategory, toggleAttributeFilterable } from "@/actions/admin";
import { ActionForm } from "@/components/dashboard/action-form";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Act = (prev: unknown, fd: FormData) => Promise<{ ok: boolean; error?: string; message?: string }>;

export function CreateCategoryForm({ parents, action }: { parents: { id: string; name: string }[]; action: Act }) {
  return (
    <ActionForm action={action} className="space-y-3">
      {(pending) => (
        <>
          <Field label="Название">
            <Input name="name" required />
          </Field>
          <Field label="Slug" hint="Пусто — сгенерируется из названия">
            <Input name="slug" />
          </Field>
          <Field label="Родительская категория">
            <Select name="parentId" defaultValue="">
              <option value="">— верхний уровень —</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          </Field>
          <Button className="w-full" disabled={pending}>Создать</Button>
        </>
      )}
    </ActionForm>
  );
}

export function CategoryActions({ id, name, deletable }: { id: string; name: string; deletable: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex gap-1">
      <Button
        size="icon"
        variant="ghost"
        className="h-8 w-8"
        disabled={pending}
        title="Переименовать"
        onClick={() => {
          const n = prompt("Новое название", name);
          if (n && n !== name) start(() => renameCategory(id, n));
        }}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="h-8 w-8 text-red-600"
        disabled={pending || !deletable}
        title={deletable ? "Удалить" : "Есть подкатегории или товары"}
        onClick={() =>
          confirm(`Удалить «${name}»?`) &&
          start(async () => {
            const r = await deleteCategory(id);
            if (!r.ok) alert(r.error);
          })
        }
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function AttributeChip({ id, name, unit, isFilterable }: { id: string; name: string; unit: string | null; isFilterable: boolean }) {
  const [pending, start] = useTransition();
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs", isFilterable ? "border-primary/40 bg-orange-50" : "border-border bg-white", pending && "opacity-50")}>
      <button
        title={isFilterable ? "Участвует в фильтрах — нажмите, чтобы отключить" : "Не в фильтрах — нажмите, чтобы включить"}
        className="cursor-pointer"
        onClick={() => start(() => toggleAttributeFilterable(id, !isFilterable))}
      >
        <Filter className={cn("h-3 w-3", isFilterable ? "text-primary" : "text-zinc-300")} />
      </button>
      {name}
      {unit && <span className="text-muted-foreground">, {unit}</span>}
      <button className="cursor-pointer text-muted-foreground hover:text-red-600" title="Удалить" onClick={() => confirm(`Удалить характеристику «${name}»?`) && start(() => deleteCategoryAttribute(id))}>
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

export function AddAttributeForm({ categoryId, action }: { categoryId: string; action: Act }) {
  return (
    <ActionForm action={action} className="flex flex-wrap gap-2">
      {(pending) => (
        <>
          <input type="hidden" name="categoryId" value={categoryId} />
          <Input name="name" placeholder="Новая характеристика" className="h-8 w-48 text-xs" required />
          <Input name="unit" placeholder="ед." className="h-8 w-16 text-xs" />
          <Button size="sm" variant="outline" disabled={pending}>Добавить</Button>
        </>
      )}
    </ActionForm>
  );
}
