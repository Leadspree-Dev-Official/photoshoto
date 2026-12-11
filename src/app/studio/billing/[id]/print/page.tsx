import { notFound } from "next/navigation";
import { resolveStudio } from "@/lib/studio-context";
import { getInvoices } from "@/lib/studio-data";
import { formatCurrency, formatDate } from "@/lib/utils";
import { amountInWords } from "@/lib/billing/tax";

export default async function InvoicePrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { studio } = await resolveStudio();
  const invoices = await getInvoices(studio.id);
  const invoice = invoices.find((item) => item.id === id);
  if (!invoice) notFound();

  const cgst = invoice.cgst ?? invoice.taxAmount / 2;
  const sgst = invoice.sgst ?? invoice.taxAmount - cgst;
  const igst = invoice.igst ?? 0;

  return (
    <div className="mx-auto max-w-3xl bg-white p-10 text-ink print:p-0">
      <div className="flex items-start justify-between gap-6 border-b border-line pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-clay">Invoice</p>
          <h1 className="mt-2 font-display text-4xl">{invoice.number}</h1>
          <p className="mt-2 text-sm text-muted">
            Issued {formatDate(invoice.issueDate)} · Due {formatDate(invoice.dueDate)}
          </p>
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
          {invoice.placeOfSupply ? <p className="text-sm text-muted">Place of supply: {invoice.placeOfSupply}</p> : null}
        </div>
        <div className="sm:text-right">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">Amount due</p>
          <p className="mt-2 font-display text-3xl">{formatCurrency(invoice.balanceDue)}</p>
          <p className="text-sm text-muted">Total {formatCurrency(invoice.totalAmount)}</p>
        </div>
      </div>

      <table className="mt-8 w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-[0.65rem] uppercase tracking-[0.14em] text-muted">
            <th className="py-2 font-semibold">Description</th>
            <th className="py-2 text-right font-semibold">Qty</th>
            <th className="py-2 text-right font-semibold">Rate</th>
            <th className="py-2 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item) => (
            <tr key={item.id} className="border-b border-line/60">
              <td className="py-3">{item.description}</td>
              <td className="py-3 text-right">{item.quantity}</td>
              <td className="py-3 text-right">{formatCurrency(item.unitPrice)}</td>
              <td className="py-3 text-right">{formatCurrency(item.quantity * item.unitPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6 ml-auto max-w-xs space-y-2 text-sm">
        <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatCurrency(invoice.subtotal)}</span></div>
        {invoice.discountAmount ? <div className="flex justify-between"><span className="text-muted">Discount</span><span>-{formatCurrency(invoice.discountAmount)}</span></div> : null}
        <div className="flex justify-between"><span className="text-muted">{igst > 0 ? "IGST" : "CGST + SGST"}</span><span>{formatCurrency(invoice.taxAmount)}</span></div>
        <div className="flex justify-between border-t border-line pt-2 font-medium"><span>Total</span><span>{formatCurrency(invoice.totalAmount)}</span></div>
        <div className="flex justify-between"><span className="text-muted">Paid</span><span>{formatCurrency(invoice.amountPaid)}</span></div>
        <div className="flex justify-between font-medium"><span>Balance due</span><span>{formatCurrency(invoice.balanceDue)}</span></div>
        <p className="text-xs text-muted">{igst > 0 ? `IGST ${formatCurrency(igst)}` : `CGST ${formatCurrency(cgst)} · SGST ${formatCurrency(sgst)}`}</p>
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

      {(invoice.notes || invoice.terms) ? (
        <div className="mt-8 space-y-2 text-sm text-ink-soft">
          {invoice.notes ? <p>{invoice.notes}</p> : null}
          {invoice.terms ? <p className="text-muted">{invoice.terms}</p> : null}
        </div>
      ) : null}

      <p className="mt-10 text-center text-xs text-muted print:hidden">Use your browser’s Print dialog to save as PDF.</p>
    </div>
  );
}
