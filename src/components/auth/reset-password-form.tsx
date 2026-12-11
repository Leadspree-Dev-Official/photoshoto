"use client";

import { useActionState } from "react";
import { resetPasswordAction, type AuthFormState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(resetPasswordAction, {});
  return (
    <div className="space-y-8">
      <div className="space-y-2.5">
        <p className="eyebrow">New password</p>
        <h1 className="font-display text-4xl leading-tight">Choose a new password</h1>
        <p className="text-sm text-muted">Use at least 8 characters.</p>
      </div>
      <form action={formAction} className="space-y-5">
        <Field label="New password"><Input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
        <Field label="Confirm password"><Input name="confirm" type="password" required minLength={8} autoComplete="new-password" /></Field>
        {state.error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p> : null}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "Updating…" : "Update password"}</Button>
      </form>
    </div>
  );
}
