"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/card";

type State = { ok: boolean; error?: string; message?: string } | undefined;

/** Обёртка над server action с выводом результата */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: State, fd: FormData) => Promise<State>;
  children: (pending: boolean) => React.ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className}>
      {children(pending)}
      {state?.error && <Alert variant="error" className="mt-3">{state.error}</Alert>}
      {state?.ok && state.message && <Alert variant="success" className="mt-3">{state.message}</Alert>}
    </form>
  );
}
