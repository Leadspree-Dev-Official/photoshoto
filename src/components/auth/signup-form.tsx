"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signupAction, type AuthFormState } from "@/app/(auth)/actions";
import { DemoLoginButton } from "@/components/auth/demo-login-button";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export function SignupForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    signupAction,
    {},
  );

  return (
    <div className="space-y-8">
      <div className="space-y-2.5">
        <p className="eyebrow">Join PhotoShoto</p>
        <h1 className="font-display text-4xl leading-tight">
          Create your photographer account
        </h1>
        <p className="text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="link-underline text-clay">
            Sign in
          </Link>
        </p>
      </div>

      <form action={formAction} className="space-y-5">
        <Field label="Your name">
          <Input
            name="fullName"
            required
            autoComplete="name"
            placeholder="Aarohi Sen"
          />
        </Field>
        <Field label="Email">
          <Input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@studio.com"
          />
        </Field>
        <Field
          label="Password"
          hint="At least 8 characters."
        >
          <Input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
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
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="text-xs leading-relaxed text-muted">
        Your studio stays private until you publish it to the marketplace.
      </p>

      <div className="border-t border-line pt-6">
        <p className="mb-3 text-center text-xs text-muted">
          Just exploring? No signup needed:
        </p>
        <DemoLoginButton label="Open the demo studio" />
      </div>
    </div>
  );
}
