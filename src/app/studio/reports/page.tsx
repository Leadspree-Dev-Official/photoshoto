import { resolveStudio } from "@/lib/studio-context";
import { getExpenses, getInvoices, getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { ReportExport } from "@/components/studio/report-export";

export default async function ReportsPage() {
  const { studio } = await resolveStudio();
  const [invoices, projects, expenses] = await Promise.all([
    getInvoices(studio.id),
    getProjects(studio.id, { includeArchived: true }),
    getExpenses(studio.id),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const totalInvoiced = invoices.reduce((s, i) => s + i.totalAmount, 0);
  const collected = invoices.reduce((s, i) => s + i.amountPaid, 0);
  const outstanding = invoices.reduce((s, i) => s + i.balanceDue, 0);
  const gst = invoices.reduce((s, i) => s + i.taxAmount, 0);
  const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0);

  const aging = {
    current: invoices.filter((i) => i.balanceDue > 0 && i.dueDate >= today).reduce((s, i) => s + i.balanceDue, 0),
    pastDue: invoices.filter((i) => i.balanceDue > 0 && i.dueDate < today).reduce((s, i) => s + i.balanceDue, 0),
  };

  const byGenre = Object.entries(
    projects.reduce<Record<string, { value: number; paid: number }>>((acc, p) => {
      const key = p.genre.replace("_", " ");
      acc[key] = acc[key] || { value: 0, paid: 0 };
      acc[key].value += p.totalValue;
      acc[key].paid += p.amountPaid;
      return acc;
    }, {}),
  ).sort((a, b) => b[1].value - a[1].value);

  return (
    <div>
      <StudioPageHeader
        eyebrow="Reports"
        title="Reports"
        description="Revenue, outstanding balance, GST and profitability at a glance."
        actions={
          <ReportExport
            filename="photoshoto-report.csv"
            rows={invoices.map((i) => ({
              number: i.number,
              client: i.clientName,
              status: i.status,
              issue_date: i.issueDate,
              due_date: i.dueDate,
              total: i.totalAmount,
              paid: i.amountPaid,
              balance: i.balanceDue,
              gst: i.taxAmount,
            }))}
            label="Export invoices CSV"
          />
        }
      />
      <div className="space-y-6 px-6 py-8 md:px-10">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Invoiced", value: totalInvoiced },
            { label: "Collected", value: collected },
            { label: "Outstanding", value: outstanding },
            { label: "GST collected", value: gst },
          ].map((m) => (
            <Card key={m.label}><CardBody className="p-5">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">{m.label}</p>
              <p className="mt-1.5 font-display text-2xl">{formatCurrency(m.value)}</p>
            </CardBody></Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Outstanding aging</CardTitle></CardHeader>
            <CardBody className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-muted">Current (not due)</span><span className="font-medium">{formatCurrency(aging.current)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Past due</span><span className="font-medium text-red-700">{formatCurrency(aging.pastDue)}</span></div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Profitability</CardTitle></CardHeader>
            <CardBody className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-muted">Revenue (collected)</span><span className="font-medium">{formatCurrency(collected)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Expenses</span><span className="font-medium">{formatCurrency(expenseTotal)}</span></div>
              <div className="flex justify-between border-t border-line pt-3"><span className="text-muted">Margin</span><span className="font-display text-lg">{formatCurrency(collected - expenseTotal)}</span></div>
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Revenue by genre</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            {byGenre.map(([genre, data]) => (
              <div key={genre} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white/60 p-4">
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">{genre}</Badge>
                  <span className="text-xs text-muted">{formatCurrency(data.paid)} collected</span>
                </div>
                <span className="font-display text-lg">{formatCurrency(data.value)}</span>
              </div>
            ))}
            {!byGenre.length ? <p className="text-sm text-muted">No project revenue yet.</p> : null}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
