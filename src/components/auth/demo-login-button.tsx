"use client";

import { useActionState } from "react";
import { Sparkles } from "lucide-react";
import { demoLoginAction, type DemoLoginState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";

export function DemoLoginButton({
  label = "Enter the demo studio",
  className,
}: {
  label?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<DemoLoginState, FormData>(
    demoLoginAction,
    {},
  );

  return (
    <div className={className}>
      <form action={formAction}>
        <Button
          type="submit"
          name="demo"
          value="1"
          variant="secondary"
          size="lg"
          className="w-full"
          disabled={pending}
        >
          <Sparkles className="h-4 w-4 text-clay" />
          {pending ? "Opening the demo…" : label}
        </Button>
      </form>
      {state.error ? (
        <p className="mt-3 rounded-xl border border-gold/40 bg-[#f9f0de] px-4 py-3 text-xs leading-relaxed text-[#6d4f1d]">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
