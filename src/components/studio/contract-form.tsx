"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { createContractAction, type DocState } from "@/app/studio/contracts/actions";
import type { Project } from "@/lib/types";

const DEFAULT_BODY = `Photography Services Agreement

1. Scope: The studio will provide photography services as agreed in the booking details.
2. Payment: The retainer is due on signing. Remaining milestones are due as scheduled on the invoice.
3. Delivery: Edited deliverables will be provided by the agreed delivery date.
4. Cancellation/Reschedule: Retainer is non-refundable. Reschedules are subject to availability.
5. Usage: The studio may use images for portfolio/promotion unless agreed otherwise in writing.

By signing, the client agrees to these terms.`;

export function ContractForm({ demoMode, projects }: { demoMode: boolean; projects: Project[] }) {
  const [state, action, pending] = useActionState<DocState, FormData>(createContractAction, {});
  const [projectId, setProjectId] = useState("");
  const project = projects.find((p) => p.id === projectId);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="space-y-6">
      {demoMode ? <div className="rounded-xl border border-gold/40 bg-[#f9f0de] px-4 py-3 text-sm text-[#6d4f1d]">Demo mode — connect Supabase to save contracts.</div> : null}
      <Card><CardBody className="grid gap-5 md:grid-cols-2">
        <Field label="Project (optional)">
          <Select name="projectId" value={projectId} onChange={(e) => { const id = e.target.value; setProjectId(id); const pr = projects.find(p=>p.id===id); if (pr){ setName(pr.clientName); setEmail(pr.clientEmail); } }}>
            <option value="">No project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </Select>
        </Field>
        <Field label="Title"><Input name="title" required defaultValue={project ? `${project.title} contract` : "Photography services agreement"} /></Field>
        <Field label="Client name"><Input name="clientName" required value={name} onChange={(e)=>setName(e.target.value)} /></Field>
        <Field label="Client email"><Input name="clientEmail" type="email" value={email} onChange={(e)=>setEmail(e.target.value)} /></Field>
        <Field label="Agreement" className="md:col-span-2"><Textarea name="body" defaultValue={DEFAULT_BODY} className="min-h-[280px]" /></Field>
        <div className="md:col-span-2 flex items-center gap-3">
          <Button type="submit" variant="clay" disabled={pending}>{pending ? "Creating…" : "Create contract"}</Button>
          {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
        </div>
      </CardBody></Card>
    </form>
  );
}
