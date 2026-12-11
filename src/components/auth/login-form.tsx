"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, signInWithGoogleAction, type AuthFormState } from "@/app/(auth)/actions";
import { DemoLoginButton } from "@/components/auth/demo-login-button";
import { ResendVerificationForm } from "@/components/auth/resend-verification-form";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export function LoginForm({
  next,
  notice,
}: {
  next?: string;
  notice?: string;
}) {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    loginAction,
    {},
  );

  return (
    <div className="space-y-8">
      <div className="space-y-2.5">
        <p className="eyebrow">Welcome back</p>
        <h1 className="font-display text-4xl leading-tight">Sign in to your studio</h1>
        <p className="text-sm text-muted">
          New here?{" "}
          <Link href="/signup" className="link-underline text-clay">
            Create a photographer account
          </Link>
        </p>
      </div>

      {notice === "check-email" ? (
        <div className="rounded-xl border border-sage/40 bg-sage-soft px-4 py-3 text-sm text-sage">
          Check your inbox — we sent a confirmation link. Sign in once your email is verified.
        </div>
      ) : null}
      {notice === "reset-sent" ? (
        <div className="rounded-xl border border-sage/40 bg-sage-soft px-4 py-3 text-sm text-sage">
          Password reset link sent. Check your inbox.
        </div>
      ) : null}
      {notice === "google-unavailable" ? (
        <div className="rounded-xl border border-gold/40 bg-[#f9f0de] px-4 py-3 text-sm text-[#6d4f1d]">
          Google sign-in isn’t configured yet. Use email/password or the demo studio.
        </div>
      ) : null}

      <form action={formAction} className="space-y-5">
        <input type="hidden" name="next" value={next || "/studio"} />
        <Field label="Email">
          <Input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@studio.com"
          />
        </Field>
        <Field label="Password" hint={<Link href="/forgot-password" className="link-underline text-clay">Forgot password?</Link>}>
          <Input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
          />
        </Field>
        {state.error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </p>
        ) : null}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={pending}
        >
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="flex items-center gap-3 text-[0.65rem] uppercase tracking-[0.16em] text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <form action={signInWithGoogleAction}>
        <Button type="submit" variant="secondary" size="lg" className="w-full">Continue with Google</Button>
      </form>
      <DemoLoginButton />
      <ResendVerificationForm />
      <p className="text-center text-xs text-muted">
        One click, no account — explore a fully loaded studio with sample
        shoots, invoices and a published website.
      </p>

      <p className="text-xs leading-relaxed text-muted">
        By continuing you agree to the PhotoShoto terms and privacy policy.
      </p>
    </div>
  );
}
