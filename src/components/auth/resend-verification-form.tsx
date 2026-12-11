"use client";

import { useActionState } from "react";
import { resendVerificationAction, type AuthFormState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";

export function ResendVerificationForm() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(resendVerificationAction, {});
  return (
    <form action={action} className="space-y-2 rounded-xl border border-line bg-paper-deep/30 p-4">
      <p className="text-xs font-medium text-ink-soft">Need a new verification email?</p>
      <div className="flex gap-2">
        <Input name="email" type="email" required placeholder="you@studio.com" className="h-10" />
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>{pending ? "Sending…" : "Resend"}</Button>
      </div>
      {state.error ? <p className="text-xs text-red-700">{state.error}</p> : null}
    </form>
  );
}
