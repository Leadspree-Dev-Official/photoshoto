import { resolveStudio } from "@/lib/studio-context";
import { getExpenses, getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ExpenseForm } from "@/components/studio/expense-form";
import { deleteExpenseAction } from "./actions";

export default async function ExpensesPage() {
  const { studio, demoMode } = await resolveStudio();
  const [expenses, projects] = await Promise.all([getExpenses(studio.id), getProjects(studio.id, { includeArchived: true })]);
  const total = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <div>
      <StudioPageHeader eyebrow="Money out" title="Expenses" description="Track costs per project and keep profitability honest." badge={{ label: formatCurrency(total), tone: "neutral" }} />
      <div className="space-y-6 px-6 py-8 md:px-10">
        <ExpenseForm demoMode={demoMode} projects={projects} />
        <Card>
          <CardBody className="space-y-3">
            {expenses.map((e) => (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white/60 p-4">
                <div>
                  <p className="text-sm font-medium">{e.category} {e.vendor ? <span className="text-muted">· {e.vendor}</span> : null}</p>
                  <p className="text-xs text-muted">{formatDate(e.date)}{e.description ? ` · ${e.description}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  {e.billable ? <Badge tone="gold">billable</Badge> : null}
                  <span className="font-display text-lg">{formatCurrency(e.amount)}</span>
                  {!demoMode ? (
                    <form action={deleteExpenseAction}>
                      <input type="hidden" name="id" value={e.id} />
                      <button type="submit" className="rounded-lg px-2 py-1 text-xs text-muted hover:bg-paper-deep hover:text-red-700">Remove</button>
                    </form>
                  ) : null}
                </div>
              </div>
            ))}
            {!expenses.length ? <p className="text-sm text-muted">No expenses yet.</p> : null}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
