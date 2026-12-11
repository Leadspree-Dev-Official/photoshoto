"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import {
  createCreditNoteAction,
  markInvoiceSentAction,
  recordPaymentAction,
  sendInvoiceEmailAction,
  voidInvoiceAction,
  type InvoiceFormState,
} from "@/app/studio/billing/actions";

function SubmitButton({
  label,
  pendingLabel,
  variant = "primary",
}: {
  label: string;
  pendingLabel: string;
  variant?: "primary" | "secondary" | "clay" | "danger" | "ghost";
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} size="sm" disabled={pending}>
      {pending ? pendingLabel : label}
    </Button>
  );
}

export function InvoiceActions({
  invoiceId,
  shareUrl,
  status,
  balanceDue,
  demoMode,
}: {
  invoiceId: string;
  shareUrl?: string;
  status: string;
  balanceDue: number;
  demoMode: boolean;
}) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Actions</CardTitle>
          <p className="mt-1 text-xs text-muted">
            Send a share link, record payments, or void a draft.
          </p>
        </CardHeader>
        <CardBody className="space-y-3">
          {demoMode ? (
            <p className="rounded-xl border border-gold/40 bg-[#f9f0de] px-3 py-2 text-xs text-[#6d4f1d]">
              Demo mode — actions need Supabase connected.
            </p>
          ) : null}

          <form action={markInvoiceSentAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="invoiceId" value={invoiceId} />
            <SubmitButton
              label={status === "draft" ? "Mark sent / generate link" : "Refresh share link"}
              pendingLabel="Working…"
              variant="clay"
            />
            {shareUrl ? (
              <a
                href={shareUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium text-clay link-underline"
              >
                Open share link
              </a>
            ) : null}
          </form>

          <form action={sendInvoiceEmailAction}>
            <input type="hidden" name="invoiceId" value={invoiceId} />
            <SubmitButton label="Send by email" pendingLabel="Sending…" variant="secondary" />
            <span className="ml-2 text-[11px] text-muted">Uses RESEND_API_KEY; requires client email.</span>
          </form>

          {status !== "paid" && status !== "void" ? (
            <form action={voidInvoiceAction}>
              <input type="hidden" name="invoiceId" value={invoiceId} />
              <SubmitButton label="Void invoice" pendingLabel="Voiding…" variant="secondary" />
            </form>
          ) : null}

          {shareUrl ? (
            <p className="break-all rounded-xl bg-paper-deep/50 px-3 py-2 text-[11px] text-muted">
              {shareUrl}
            </p>
          ) : (
            <p className="text-xs text-muted">
              No share link yet. Mark as sent to generate one.
            </p>
          )}
        </CardBody>
      </Card>

      {status !== "void" && balanceDue > 0 ? (
        <RecordPaymentForm
          invoiceId={invoiceId}
          balanceDue={balanceDue}
          demoMode={demoMode}
        />
      ) : null}
    </div>
  );
}

export function RecordPaymentForm({
  invoiceId,
  balanceDue,
  demoMode,
}: {
  invoiceId: string;
  balanceDue: number;
  demoMode: boolean;
}) {
  const [state, formAction] = useActionState<InvoiceFormState, FormData>(
    recordPaymentAction,
    {},
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Record payment</CardTitle>
        <p className="mt-1 text-xs text-muted">
          Manual payments (UPI/bank/cash). This updates the balance and milestones.
        </p>
      </CardHeader>
      <CardBody>
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="invoiceId" value={invoiceId} />
          <Field label="Amount (₹)" error={state.fieldErrors?.amount}>
            <Input
              name="amount"
              type="number"
              min={1}
              step="0.01"
              defaultValue={balanceDue}
              required
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Method">
              <Select name="method" defaultValue="upi">
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank transfer</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="razorpay">Razorpay</option>
                <option value="other">Other</option>
              </Select>
            </Field>
            <Field label="Paid on">
              <Input name="paidAt" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
            </Field>
          </div>
          <Field label="Reference / UTR">
            <Input name="reference" placeholder="UPI ref / bank UTR" />
          </Field>
          <Field label="Note">
            <Textarea name="notes" placeholder="Optional note" />
          </Field>
          {state.error ? <p className="text-xs text-red-700">{state.error}</p> : null}
          {state.message ? <p className="text-xs text-sage">{state.message}</p> : null}
          <Button type="submit" variant="primary" size="sm" disabled={demoMode}>
            Record payment
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

export function CreditNoteForm({
  invoiceId,
  balanceDue,
  demoMode,
}: {
  invoiceId: string;
  balanceDue: number;
  demoMode: boolean;
}) {
  const [state, formAction] = useActionState<InvoiceFormState, FormData>(
    createCreditNoteAction,
    {},
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Credit note / refund</CardTitle>
        <p className="mt-1 text-xs text-muted">Issue a credit note to reduce the outstanding balance (e.g. refund/adjustment). Stored in `credit_notes`.</p>
      </CardHeader>
      <CardBody>
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="invoiceId" value={invoiceId} />
          <Field label="Amount (₹)" error={state.fieldErrors?.amount}>
            <Input name="amount" type="number" min={1} step="0.01" defaultValue={balanceDue} required />
          </Field>
          <Field label="Reason">
            <Textarea name="reason" placeholder="Refund / discount adjustment / cancelled add-on" />
          </Field>
          {state.error ? <p className="text-xs text-red-700">{state.error}</p> : null}
          {state.message ? <p className="text-xs text-sage">{state.message}</p> : null}
          <Button type="submit" variant="secondary" size="sm" disabled={demoMode}>Create credit note</Button>
        </form>
      </CardBody>
    </Card>
  );
}
