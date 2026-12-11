"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { createExpenseAction, type ExpenseState } from "@/app/studio/expenses/actions";
import type { Project } from "@/lib/types";

export function ExpenseForm({ demoMode, projects }: { demoMode: boolean; projects: Project[] }) {
  const [state, action, pending] = useActionState<ExpenseState, FormData>(createExpenseAction, {});
  return (
    <Card>
      <CardHeader><CardTitle>Add expense</CardTitle></CardHeader>
      <CardBody>
        <form action={action} className="grid gap-4 md:grid-cols-3">
          <Field label="Category"><Input name="category" required placeholder="Second shooter" /></Field>
          <Field label="Vendor"><Input name="vendor" placeholder="Rhea Fernandes" /></Field>
          <Field label="Amount (₹)"><Input name="amount" type="number" min="0" step="1" required /></Field>
          <Field label="Date"><Input name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></Field>
          <Field label="Project">
            <Select name="projectId" defaultValue="">
              <option value="">No project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </Select>
          </Field>
          <Field label="Note"><Input name="description" placeholder="What was this for?" /></Field>
          <label className="flex items-center gap-2 text-sm md:col-span-3"><input type="checkbox" name="billable" className="accent-[#a9562b]" /> Billable to client</label>
          <div className="md:col-span-3 flex items-center gap-3">
            <Button type="submit" variant="clay" disabled={pending || demoMode}>{pending ? "Adding…" : "Add expense"}</Button>
            {demoMode ? <p className="text-xs text-muted">Connect Supabase to save.</p> : null}
            {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
            {state.message ? <p className="text-sm text-sage">{state.message}</p> : null}
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
