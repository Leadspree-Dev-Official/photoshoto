"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { submitVerificationAction, type VerificationState } from "@/app/studio/verification/actions";

export function VerificationForm({ demoMode, disabled }: { demoMode: boolean; disabled: boolean }) {
  const [state, action, pending] = useActionState<VerificationState, FormData>(submitVerificationAction, {});
  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit for verification</CardTitle>
        <p className="mt-1 text-xs text-muted">Add a link to your ID/GST/portfolio proof. Documents storage upload can be wired later; a URL works now.</p>
      </CardHeader>
      <CardBody>
        <form action={action} className="space-y-4">
          <Field label="Document URL"><Input name="documentUrl" type="url" placeholder="https://drive.google.com/..." /></Field>
          <Field label="GSTIN"><Input name="gstin" placeholder="22AAAAA0000A1Z5" /></Field>
          <Field label="Note to the review team"><Textarea name="note" placeholder="Anything we should know?" /></Field>
          {demoMode ? <p className="text-xs text-muted">Connect Supabase to submit.</p> : null}
          {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
          {state.message ? <p className="text-sm text-sage">{state.message}</p> : null}
          <Button type="submit" variant="clay" disabled={pending || demoMode || disabled}>
            {pending ? "Submitting…" : disabled ? "Already submitted" : "Submit for review"}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
