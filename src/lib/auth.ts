import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { SESSION_COOKIE, signSession, verifySession, type SessionPayload } from "./session-token";

export async function createSession(payload: SessionPayload) {
  const token = await signSession(payload);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export const getSession = cache(async (): Promise<SessionPayload | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySession(token);
});

/** Текущий пользователь из БД (null для гостя или удалённого пользователя) */
export const getCurrentUser = cache(async () => {
  const s = await getSession();
  if (!s) return null;
  return db.user.findUnique({
    where: { id: s.userId },
    select: { id: true, email: true, name: true, phone: true, role: true, seller: true },
  });
});

export async function requireRole(...roles: SessionPayload["role"][]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!roles.includes(user.role)) redirect("/");
  return user;
}

export async function requireSeller() {
  const user = await requireRole("seller");
  if (!user.seller) redirect("/");
  return { user, seller: user.seller };
}
