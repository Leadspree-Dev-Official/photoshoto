import Link from "next/link";
import { Plus } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getInvoices } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { InvoiceStatus } from "@/lib/types";

const STATUS_TONE: Record<InvoiceStatus, "sage" | "gold" | "danger" | "neutral"> = {
  paid: "sage",
  partially_paid: "gold",
  sent: "gold",
  draft: "neutral",
  overdue: "danger",
  void: "neutral",
  refunded: "neutral",
};

export default async function BillingPage() {
  const { studio } = await resolveStudio();
  const invoices = await getInvoices(studio.id);

  const outstanding = invoices.reduce((sum, invoice) => sum + invoice.balanceDue, 0);
  const collected = invoices.reduce((sum, invoice) => sum + invoice.amountPaid, 0);

  return (
    <div>
      <StudioPageHeader
        eyebrow="Milestone billing"
        title="Billing"
        description="Every invoice, retainer and balance — built around shoot dates, not generic due dates."
        actions={
          <Link href="/studio/billing/new" className={buttonStyles({ variant: "primary" })}>
            <Plus className="h-4 w-4" />
            New invoice
          </Link>
        }
      />

      <div className="px-6 py-8 md:px-10">
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <Card>
            <CardBody className="p-5">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
                Collected
              </p>
              <p className="mt-1.5 font-display text-2xl">{formatCurrency(collected)}</p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="p-5">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
                Outstanding
              </p>
              <p className="mt-1.5 font-display text-2xl">{formatCurrency(outstanding)}</p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="p-5">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
                Invoices
              </p>
              <p className="mt-1.5 font-display text-2xl">{invoices.length}</p>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-3">
          {invoices.map((invoice) => {
            const paidMilestones = invoice.milestones.filter(
              (milestone) => milestone.status === "paid",
            ).length;
            return (
              <Link key={invoice.id} href={`/studio/billing/${invoice.id}`} className="block">
                <Card className="transition hover:border-clay/50">
                  <CardBody className="flex flex-wrap items-center justify-between gap-4 p-5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-xl">{invoice.number}</p>
                        <Badge tone={STATUS_TONE[invoice.status]}>
                          {invoice.status.replace("_", " ")}
                        </Badge>
                        {invoice.taxInclusive ? (
                          <Badge tone="neutral">tax inclusive</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {invoice.clientName} · issued {formatDate(invoice.issueDate)} ·
                        due {formatDate(invoice.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-6">
                      <p className="text-xs text-muted">
                        {paidMilestones}/{invoice.milestones.length || 0} milestones paid
                      </p>
                      <div className="text-right">
                        <p className="font-display text-2xl">
                          {formatCurrency(invoice.totalAmount)}
                        </p>
                        <p className="text-xs text-muted">
                          {formatCurrency(invoice.balanceDue)} outstanding
                        </p>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              </Link>
            );
          })}

          {!invoices.length ? (
            <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">
              No invoices yet. Create one and pick a photography milestone schedule.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
