"use client";

import { useTransition } from "react";
import { setSellerVerified } from "@/actions/admin";
import { Button } from "@/components/ui/button";

export function VerifyToggle({ id, isVerified }: { id: string; isVerified: boolean }) {
  const [pending, start] = useTransition();
  return (
    <Button size="sm" variant={isVerified ? "outline" : "default"} disabled={pending} onClick={() => start(() => setSellerVerified(id, !isVerified))}>
      {isVerified ? "Снять верификацию" : "Верифицировать"}
    </Button>
  );
}
