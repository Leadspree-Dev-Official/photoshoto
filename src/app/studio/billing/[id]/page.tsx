import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getCreditNotes, getInvoicePayments, getInvoices } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import { amountInWords } from "@/lib/billing/tax";

import { CreditNoteForm, InvoiceActions } from "@/components/studio/invoice-actions";

const TRIGGER_LABEL: Record<string, string> = {
  contract_signed: "On contract signing",
  days_before_event: "Before event",
  event_day: "Shoot day",
  delivery_due: "On delivery",
  fixed_date: "Fixed date",
};

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { studio, demoMode } = await resolveStudio();
  const invoices = await getInvoices(studio.id);
  const invoice = invoices.find((item) => item.id === id);

  if (!invoice) notFound();
  const [payments, creditNotes] = await Promise.all([
    getInvoicePayments(studio.id, invoice.id),
    getCreditNotes(studio.id, invoice.id),
  ]);

  const cgst = invoice.cgst ?? invoice.taxAmount / 2;
  const sgst = invoice.sgst ?? invoice.taxAmount - cgst;
  const igst = invoice.igst ?? 0;
  const isDraft = invoice.status === "draft";
  const shareUrl = invoice.publicToken
    ? `${process.env.NEXT_PUBLIC_APP_URL || ""}/invoice/${invoice.publicToken}`
    : undefined;

  return (
    <div>
      <StudioPageHeader
        eyebrow={`Invoice ${invoice.number}`}
        title={invoice.clientName}
        description={`Issued ${formatDate(invoice.issueDate)} · due ${formatDate(invoice.dueDate)}${
          invoice.placeOfSupply ? ` · place of supply ${invoice.placeOfSupply}` : ""
        }`}
        badge={{ label: invoice.status.replace("_", " "), tone: invoice.status === "paid" ? "sage" : "gold" }}
        actions={
          <>
            <Link
              href="/studio/billing"
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              <ArrowLeft className="h-4 w-4" />
              Billing
            </Link>
            <Link
              href={`/studio/billing/${invoice.id}/edit`}
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              Edit
            </Link>
            <Link
              href={`/studio/billing/${invoice.id}/print`}
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              <Download className="h-4 w-4" />
              PDF / Print
            </Link>
          </>
        }
      />

      <div className="grid gap-6 px-6 py-8 lg:grid-cols-[1.5fr_1fr] md:px-10">
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Line items</CardTitle>
              <Badge tone="neutral">{invoice.taxType}</Badge>
            </CardHeader>
            <CardBody className="space-y-4">
              <div className="overflow-hidden rounded-xl border border-line">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-paper-deep/50 text-left text-[0.65rem] uppercase tracking-[0.14em] text-muted">
                      <th className="px-4 py-2.5 font-semibold">Description</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Qty</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Rate</th>
                      <th className="px-4 py-2.5 text-right font-semibold">GST</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item) => (
                      <tr key={item.id} className="border-b border-line/60 last:border-0">
                        <td className="px-4 py-3">
                          {item.description}
                          {item.hsnSac ? (
                            <span className="ml-2 text-xs text-muted">
                              SAC {item.hsnSac}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-right">{item.quantity}</td>
                        <td className="px-4 py-3 text-right">
                          {formatCurrency(item.unitPrice)}
                        </td>
                        <td className="px-4 py-3 text-right">{item.taxRate}%</td>
                        <td className="px-4 py-3 text-right font-medium">
                          {formatCurrency(item.quantity * item.unitPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="ml-auto max-w-xs space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span>{formatCurrency(invoice.subtotal)}</span>
                </div>
                {invoice.discountAmount ? (
                  <div className="flex justify-between">
                    <span className="text-muted">Discount</span>
                    <span>-{formatCurrency(invoice.discountAmount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span className="text-muted">
                    {invoice.taxType} {invoice.taxInclusive ? "(in price)" : ""}
                  </span>
                  <span>{formatCurrency(invoice.taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-line pt-2 font-medium">
                  <span>Total</span>
                  <span className="font-display text-lg">
                    {formatCurrency(invoice.totalAmount)}
                  </span>
                </div>
                <p className="text-xs text-muted">
                  {igst > 0
                    ? `IGST ${formatCurrency(igst)}`
                    : `CGST ${formatCurrency(cgst)} · SGST ${formatCurrency(sgst)}`}
                </p>
              </div>

              <p className="rounded-xl bg-paper-deep/50 px-4 py-3 text-xs italic text-muted">
                {amountInWords(invoice.totalAmount)}
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Milestone schedule</CardTitle>
              <p className="mt-1 text-xs text-muted">
                Anchored to the contract, shoot date and delivery date.
              </p>
            </CardHeader>
            <CardBody className="space-y-3">
              {invoice.milestones.map((milestone) => (
                <div
                  key={milestone.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                    milestone.status === "paid"
                      ? "border-sage/40 bg-sage-soft/60"
                      : "border-line bg-white/70"
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium">{milestone.name}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {TRIGGER_LABEL[milestone.trigger] ?? milestone.trigger}
                      {milestone.offsetDays ? ` · ${milestone.offsetDays} days before` : ""} ·
                      due {formatDate(milestone.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    {milestone.nonRefundable ? (
                      <Badge tone="clay">non-refundable</Badge>
                    ) : null}
                    <Badge tone={milestone.status === "paid" ? "sage" : "gold"}>
                      {milestone.status}
                    </Badge>
                    <p className="font-display text-xl">
                      {formatCurrency(milestone.amount)}
                    </p>
                  </div>
                </div>
              ))}
              {!invoice.milestones.length ? (
                <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
                  This invoice has no milestones — it is a single-payment invoice.
                </p>
              ) : null}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <InvoiceActions
            invoiceId={invoice.id}
            shareUrl={shareUrl}
            status={invoice.status}
            balanceDue={invoice.balanceDue}
            demoMode={demoMode}
          />
          {invoice.status !== "void" && invoice.balanceDue > 0 ? (
            <CreditNoteForm invoiceId={invoice.id} balanceDue={invoice.balanceDue} demoMode={demoMode} />
          ) : null}
          <Card>
            <CardHeader><CardTitle>Credit notes</CardTitle></CardHeader>
            <CardBody className="space-y-2">
              {creditNotes.length ? creditNotes.map((cn) => (
                <div key={cn.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white/60 px-3 py-2 text-sm">
                  <div>
                    <p className="font-medium">{cn.number}</p>
                    <p className="text-xs text-muted">{formatDate(cn.issuedAt)}{cn.reason ? ` · ${cn.reason}` : ""}</p>
                  </div>
                  <p className="font-display text-lg">-{formatCurrency(cn.amount)}</p>
                </div>
              )) : <p className="text-xs text-muted">No credit notes yet.</p>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Payment status</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Paid</span>
                <span className="text-sm font-medium text-sage">
                  {formatCurrency(invoice.amountPaid)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Balance</span>
                <span className="text-sm font-medium">
                  {formatCurrency(invoice.balanceDue)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-paper-deep">
                <div
                  className="h-full rounded-full bg-sage"
                  style={{
                    width: `${Math.min(100, (invoice.amountPaid / Math.max(1, invoice.totalAmount)) * 100)}%`,
                  }}
                />
              </div>

              <div className="space-y-2 border-t border-line pt-4">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                  Payments received
                </p>
                {payments.length ? (
                  payments.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white/60 px-3 py-2 text-sm">
                      <div>
                        <p className="font-medium">{formatCurrency(payment.amount)}</p>
                        <p className="text-xs text-muted">
                          {formatDate(payment.paidAt)} · {payment.method.replace("_", " ")}
                          {payment.reference ? ` · ${payment.reference}` : ""}
                        </p>
                      </div>
                      <Badge tone={payment.status === "succeeded" ? "sage" : "neutral"}>
                        {payment.status}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted">No payments recorded yet.</p>
                )}
              </div>

              <div className="rounded-xl bg-paper-deep/60 p-4 text-xs leading-relaxed text-muted">
                <p className="font-semibold uppercase tracking-[0.14em] text-clay">
                  How this client pays
                </p>
                <p className="mt-2">
                  Direct to you — UPI QR and bank transfer are shown on the
                  invoice. Add your Razorpay keys in Settings to accept cards
                  with payment links.
                </p>
                {isDraft ? (
                  <p className="mt-2 text-clay">
                    Draft — send the invoice to start reminders.
                  </p>
                ) : null}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Terms & notes</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3 text-sm text-ink-soft">
              {invoice.notes ? <p>{invoice.notes}</p> : null}
              <p>{invoice.terms || "Payment due by the date shown. GST as applicable."}</p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
