"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { MilestonePlanner } from "@/components/studio/milestone-planner";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { createInvoiceAction, type InvoiceFormState } from "@/app/studio/billing/actions";
import { calculateInvoiceTotals } from "@/lib/billing/tax";
import { formatCurrency } from "@/lib/utils";

export interface InvoiceProjectOption {
  id: string;
  title: string;
  clientName: string;
  totalValue: number;
  eventDate?: string;
  deliveryDue?: string;
}

export function NewInvoiceForm({
  projects,
  demoMode,
}: {
  projects: InvoiceProjectOption[];
  demoMode: boolean;
}) {
  const [state, formAction, pending] = useActionState<InvoiceFormState, FormData>(
    createInvoiceAction,
    {},
  );

  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [description, setDescription] = useState(
    projects[0] ? `${projects[0].title} — photography services` : "Photography services",
  );
  const [amount, setAmount] = useState(projects[0]?.totalValue || 185000);
  const [taxInclusive, setTaxInclusive] = useState(true);
  const [isInterstate, setIsInterstate] = useState(false);
  const [notes, setNotes] = useState("");

  const totals = useMemo(
    () =>
      calculateInvoiceTotals({
        items: [
          {
            id: "line-1",
            description,
            quantity: 1,
            unitPrice: amount,
            taxRate: 18,
            hsnSac: "998381",
          },
        ],
        taxType: "GST",
        taxInclusive,
        isInterState: isInterstate,
      }),
    [description, amount, taxInclusive, isInterstate],
  );

  const project = projects.find((item) => item.id === projectId);

  if (!projects.length) {
    return (
      <Card>
        <CardBody className="space-y-4 p-10 text-center">
          <p className="font-display text-2xl">Create a project first</p>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-muted">
            Invoices attach to a shoot, so the client, package and milestone
            dates stay connected. Add a project, then come back.
          </p>
          <Link
            href="/studio/projects/new"
            className={buttonStyles({ variant: "primary", className: "mx-auto" })}
          >
            New project
          </Link>
        </CardBody>
      </Card>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      {demoMode ? (
        <div className="rounded-xl border border-gold/40 bg-[#f9f0de] px-4 py-3 text-sm text-[#6d4f1d]">
          Demo mode — this form previews the full flow. Connect Supabase to save
          invoices and milestone schedules.
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Invoice details</CardTitle>
          <p className="mt-1 text-xs text-muted">
            GST 18% on SAC 998381 by default. Toggle interstate if the client is
            outside your state.
          </p>
        </CardHeader>
        <CardBody className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5">
            <Field label="Project" error={state.fieldErrors?.projectId}>
              <Select
                name="projectId"
                value={projectId}
                onChange={(event) => {
                  const next = projects.find((item) => item.id === event.target.value);
                  setProjectId(event.target.value);
                  if (next) {
                    setAmount(next.totalValue);
                    setDescription(`${next.title} — photography services`);
                  }
                }}
              >
                {projects.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} — {item.clientName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Line item description" error={state.fieldErrors?.description}>
              <Input
                name="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </Field>
            <Field label="Amount (₹)" error={state.fieldErrors?.unitPrice}>
              <Input
                type="number"
                name="unitPrice"
                min={1}
                value={amount}
                onChange={(event) => setAmount(Number(event.target.value) || 0)}
              />
            </Field>
            <div className="flex flex-wrap gap-6 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  name="taxInclusive"
                  checked={taxInclusive}
                  onChange={(event) => setTaxInclusive(event.target.checked)}
                  className="accent-[#a9562b]"
                />
                Prices include GST
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  name="isInterstate"
                  checked={isInterstate}
                  onChange={(event) => setIsInterstate(event.target.checked)}
                  className="accent-[#a9562b]"
                />
                Interstate (IGST)
              </label>
            </div>
            <Field label="Notes to the client" hint="Shown on the invoice and PDF.">
              <Textarea
                name="notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Thank you for booking with us. Travel and permits are billed at actuals."
              />
            </Field>
          </div>

          <div className="rounded-xl bg-paper-deep/50 p-5 text-sm">
            <p className="font-semibold uppercase tracking-[0.14em] text-clay">
              Totals
            </p>
            <div className="mt-3 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted">Net</span>
                <span>{formatCurrency(totals.taxableAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">
                  {isInterstate ? "IGST 18%" : "CGST + SGST 18%"}
                </span>
                <span>{formatCurrency(totals.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-2 font-medium">
                <span>Client pays</span>
                <span className="font-display text-xl">
                  {formatCurrency(totals.totalAmount)}
                </span>
              </div>
              <p className="text-xs text-muted">
                {isInterstate
                  ? `IGST ${formatCurrency(totals.igst)}`
                  : `CGST ${formatCurrency(totals.cgst)} · SGST ${formatCurrency(totals.sgst)}`}
              </p>
            </div>
            <Button
              type="submit"
              variant="clay"
              className="mt-4 w-full"
              disabled={pending}
            >
              {pending ? "Creating…" : "Create invoice as draft"}
            </Button>
            <p className="mt-2 text-xs text-muted">
              A draft is created first — send it once the milestones look right.
              The invoice number is assigned from your studio series.
            </p>
          </div>
        </CardBody>
      </Card>

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <MilestonePlanner
        key={projectId}
        total={totals.totalAmount}
        currency="INR"
        defaultEventDate={project?.eventDate}
        defaultDeliveryDate={project?.deliveryDue}
        clientName={project?.clientName}
      />
    </form>
  );
}
