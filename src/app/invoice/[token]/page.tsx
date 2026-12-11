import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import { amountInWords } from "@/lib/billing/tax";
import type { Invoice, Milestone } from "@/lib/types";

export const dynamic = "force-dynamic";

interface Row {
  id: string;
  number: string;
  issue_date: string;
  due_date: string;
  currency: string;
  items: Invoice["items"];
  discount_amount: number;
  tax_amount: number;
  subtotal: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  status: string;
  notes: string | null;
  terms: string | null;
  cgst: number;
  sgst: number;
  igst: number;
  is_interstate: boolean;
  place_of_supply: string | null;
  clients: { name: string; email: string | null } | null;
  photographer_studios: { name: string; city: string | null; email: string | null; phone: string | null } | null;
  invoice_milestones: Array<{
    id: string; name: string; amount: number; percentage: number; due_date: string;
    trigger: string; offset_days: number | null; status: string; non_refundable: boolean; paid_at: string | null;
  }> | null;
}

function map(row: Row): { invoice: Invoice; studio: { name: string; city?: string; email?: string; phone?: string } } {
  return {
    studio: {
      name: row.photographer_studios?.name ?? "Studio",
      city: row.photographer_studios?.city ?? undefined,
      email: row.photographer_studios?.email ?? undefined,
      phone: row.photographer_studios?.phone ?? undefined,
    },
    invoice: {
      id: row.id,
      number: row.number,
      studioId: "",
      clientName: row.clients?.name ?? "Client",
      clientEmail: row.clients?.email ?? "",
      issueDate: row.issue_date,
      dueDate: row.due_date,
      currency: row.currency,
      items: row.items ?? [],
      discountType: "flat",
      discountValue: 0,
      taxType: "GST",
      taxInclusive: false,
      isInterstate: row.is_interstate,
      cgst: Number(row.cgst ?? 0),
      sgst: Number(row.sgst ?? 0),
      igst: Number(row.igst ?? 0),
      placeOfSupply: row.place_of_supply ?? undefined,
      subtotal: Number(row.subtotal),
      discountAmount: Number(row.discount_amount),
      taxAmount: Number(row.tax_amount),
      totalAmount: Number(row.total_amount),
      amountPaid: Number(row.amount_paid),
      balanceDue: Number(row.balance_due),
      status: row.status as Invoice["status"],
      notes: row.notes ?? undefined,
      terms: row.terms ?? undefined,
      milestones: (row.invoice_milestones ?? []).map((m): Milestone => ({
        id: m.id,
        name: m.name,
        amount: Number(m.amount),
        percentage: Number(m.percentage),
        dueDate: m.due_date,
        trigger: m.trigger as Milestone["trigger"],
        offsetDays: m.offset_days ?? undefined,
        status: m.status as Milestone["status"],
        nonRefundable: m.non_refundable,
        paidAt: m.paid_at ?? undefined,
      })),
      templateId: "milestone-modern",
      createdAt: row.issue_date,
    },
  };
}

export default async function PublicInvoicePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const admin = getSupabaseAdmin();
  if (!admin) notFound();

  const { data } = await admin
    .from("invoices")
    .select(
      "id, number, issue_date, due_date, currency, items, discount_amount, tax_amount, subtotal, total_amount, amount_paid, balance_due, status, notes, terms, cgst, sgst, igst, is_interstate, place_of_supply, clients(name,email), photographer_studios(name,city,email,phone), invoice_milestones(id,name,amount,percentage,due_date,trigger,offset_days,status,non_refundable,paid_at)",
    )
    .eq("public_token", token)
    .neq("status", "void")
    .maybeSingle<Row>();

  if (!data) notFound();
  const { invoice, studio } = map(data);

  return (
    <main className="min-h-screen bg-paper px-4 py-10 text-ink">
      <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-8 shadow-sm">
        <div className="flex items-start justify-between gap-6 border-b border-line pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-clay">Invoice</p>
            <h1 className="mt-2 font-display text-4xl">{invoice.number}</h1>
            <p className="mt-2 text-sm text-muted">Issued {formatDate(invoice.issueDate)} · Due {formatDate(invoice.dueDate)}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.12em] text-muted">Status: {invoice.status.replace("_", " ")}</p>
          </div>
          <div className="text-right text-sm">
            <p className="font-medium">{studio.name}</p>
            {studio.city ? <p className="text-muted">{studio.city}</p> : null}
            {studio.email ? <p className="text-muted">{studio.email}</p> : null}
            {studio.phone ? <p className="text-muted">{studio.phone}</p> : null}
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">Bill to</p>
            <p className="mt-2 font-medium">{invoice.clientName}</p>
            {invoice.clientEmail ? <p className="text-sm text-muted">{invoice.clientEmail}</p> : null}
          </div>
          <div className="sm:text-right">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">Balance due</p>
            <p className="mt-2 font-display text-3xl">{formatCurrency(invoice.balanceDue)}</p>
            <p className="text-sm text-muted">of {formatCurrency(invoice.totalAmount)}</p>
          </div>
        </div>

        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[0.65rem] uppercase tracking-[0.14em] text-muted">
              <th className="py-2 font-semibold">Description</th>
              <th className="py-2 text-right font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item) => (
              <tr key={item.id} className="border-b border-line/60">
                <td className="py-3">{item.description}</td>
                <td className="py-3 text-right">{item.quantity}</td>
                <td className="py-3 text-right">{formatCurrency(item.quantity * item.unitPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 ml-auto max-w-xs space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatCurrency(invoice.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-muted">Tax</span><span>{formatCurrency(invoice.taxAmount)}</span></div>
          <div className="flex justify-between border-t border-line pt-2 font-medium"><span>Total</span><span>{formatCurrency(invoice.totalAmount)}</span></div>
          <div className="flex justify-between"><span className="text-muted">Paid</span><span>{formatCurrency(invoice.amountPaid)}</span></div>
          <div className="flex justify-between font-medium"><span>Balance due</span><span>{formatCurrency(invoice.balanceDue)}</span></div>
        </div>

        <p className="mt-6 rounded-xl bg-paper-deep/40 px-4 py-3 text-xs italic text-muted">{amountInWords(invoice.totalAmount)}</p>

        {invoice.milestones.length ? (
          <div className="mt-8">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">Payment schedule</p>
            <div className="mt-3 space-y-2">
              {invoice.milestones.map((m) => (
                <div key={m.id} className="flex items-center justify-between border-b border-line/60 py-2 text-sm">
                  <span>{m.name} <span className="text-muted">· due {formatDate(m.dueDate)}</span></span>
                  <span className="font-medium">{formatCurrency(m.amount)} <span className="text-xs text-muted">({m.status})</span></span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {invoice.notes ? <p className="mt-8 text-sm text-ink-soft">{invoice.notes}</p> : null}
        {invoice.terms ? <p className="mt-2 text-sm text-muted">{invoice.terms}</p> : null}
      </div>
    </main>
  );
}
