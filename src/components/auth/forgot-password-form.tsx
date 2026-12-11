"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPasswordAction, type AuthFormState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(forgotPasswordAction, {});
  return (
    <div className="space-y-8">
      <div className="space-y-2.5">
        <p className="eyebrow">Password reset</p>
        <h1 className="font-display text-4xl leading-tight">Reset your password</h1>
        <p className="text-sm text-muted">We’ll email you a secure reset link.</p>
      </div>
      <form action={formAction} className="space-y-5">
        <Field label="Email">
          <Input name="email" type="email" required autoComplete="email" placeholder="you@studio.com" />
        </Field>
        {state.error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p> : null}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</Button>
      </form>
      <p className="text-sm text-muted"><Link href="/login" className="link-underline text-clay">Back to sign in</Link></p>
    </div>
  );
}
