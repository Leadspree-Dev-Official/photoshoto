"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { updateInvoiceAction, type InvoiceFormState } from "@/app/studio/billing/actions";
import type { Invoice } from "@/lib/types";

export function InvoiceEditForm({ invoice, demoMode }: { invoice: Invoice; demoMode: boolean }) {
  const [state, action, pending] = useActionState<InvoiceFormState, FormData>(updateInvoiceAction, {});
  return (
    <Card>
      <CardHeader><CardTitle>Edit invoice</CardTitle><p className="mt-1 text-xs text-muted">Dates and notes only — totals and payments stay immutable for integrity.</p></CardHeader>
      <CardBody>
        <form action={action} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="invoiceId" value={invoice.id} />
          <Field label="Issue date"><Input name="issueDate" type="date" defaultValue={invoice.issueDate} required /></Field>
          <Field label="Due date"><Input name="dueDate" type="date" defaultValue={invoice.dueDate} required /></Field>
          <Field label="Notes to client" className="md:col-span-2"><Textarea name="notes" defaultValue={invoice.notes || ""} /></Field>
          <Field label="Terms" className="md:col-span-2"><Textarea name="terms" defaultValue={invoice.terms || ""} /></Field>
          <div className="md:col-span-2 flex items-center gap-3">
            <Button type="submit" variant="clay" disabled={pending || demoMode}>{pending ? "Saving…" : "Save invoice"}</Button>
            {demoMode ? <p className="text-xs text-muted">Connect Supabase to save.</p> : null}
            {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
            {state.message ? <p className="text-sm text-sage">{state.message}</p> : null}
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
