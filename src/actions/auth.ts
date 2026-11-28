"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession } from "@/lib/auth";
import { db } from "@/lib/db";

export type FormState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

function safeNext(next: unknown, fallback: string) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Некорректный email"),
  password: z.string().min(1, "Введите пароль"),
});

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return { error: "Неверный email или пароль" };
  }
  await createSession({ userId: user.id, role: user.role, name: user.name });
  const home = user.role === "seller" ? "/seller" : user.role === "admin" ? "/admin" : "/";
  redirect(safeNext(formData.get("next"), home));
}

const registerSchema = z
  .object({
    role: z.enum(["buyer", "seller"]),
    name: z.string().trim().min(2, "Укажите имя"),
    email: z.string().trim().toLowerCase().email("Некорректный email"),
    phone: z.string().trim().min(6, "Укажите телефон"),
    password: z.string().min(6, "Пароль — минимум 6 символов"),
    companyName: z.string().trim().optional(),
    city: z.string().trim().optional(),
    warehouseAddress: z.string().trim().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.role === "seller") {
      if (!v.companyName) ctx.addIssue({ code: "custom", path: ["companyName"], message: "Укажите название компании" });
      if (!v.city) ctx.addIssue({ code: "custom", path: ["city"], message: "Укажите город" });
      if (!v.warehouseAddress)
        ctx.addIssue({ code: "custom", path: ["warehouseAddress"], message: "Укажите адрес склада" });
    }
  });

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { error: "Проверьте поля формы", fieldErrors };
  }
  const d = parsed.data;
  if (await db.user.findUnique({ where: { email: d.email } })) {
    return { error: "Пользователь с таким email уже зарегистрирован", fieldErrors: { email: "Email занят" } };
  }
  const user = await db.user.create({
    data: {
      email: d.email,
      name: d.name,
      phone: d.phone,
      passwordHash: await bcrypt.hash(d.password, 10),
      role: d.role,
      seller:
        d.role === "seller"
          ? { create: { companyName: d.companyName!, city: d.city!, warehouseAddress: d.warehouseAddress!, phone: d.phone } }
          : undefined,
    },
  });
  await createSession({ userId: user.id, role: user.role, name: user.name });
  redirect(safeNext(formData.get("next"), user.role === "seller" ? "/seller" : "/"));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
