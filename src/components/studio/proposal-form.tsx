"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { createProposalAction, type DocState } from "@/app/studio/proposals/actions";
import type { Client, Project } from "@/lib/types";

export function ProposalForm({ demoMode, clients, projects }: { demoMode: boolean; clients: Client[]; projects: Project[] }) {
  const [state, action, pending] = useActionState<DocState, FormData>(createProposalAction, {});
  const [projectId, setProjectId] = useState("");
  const project = projects.find((p) => p.id === projectId);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="space-y-6">
      {demoMode ? <div className="rounded-xl border border-gold/40 bg-[#f9f0de] px-4 py-3 text-sm text-[#6d4f1d]">Demo mode — connect Supabase to save proposals.</div> : null}
      <Card><CardBody className="grid gap-5 md:grid-cols-2">
        <Field label="Project (optional)">
          <Select name="projectId" value={projectId} onChange={(e) => { const id = e.target.value; setProjectId(id); const pr = projects.find(p=>p.id===id); if (pr){ setName(pr.clientName); setEmail(pr.clientEmail); } }}>
            <option value="">No project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </Select>
        </Field>
        <Field label="Title"><Input name="title" required defaultValue={project ? `${project.title} proposal` : ""} placeholder="Wedding photography proposal" /></Field>
        <Field label="Client name"><Input name="clientName" required value={name} onChange={(e)=>setName(e.target.value)} /></Field>
        <Field label="Client email"><Input name="clientEmail" type="email" value={email} onChange={(e)=>setEmail(e.target.value)} /></Field>
        <Field label="Amount (₹)"><Input name="amount" type="number" min={0} defaultValue={project?.totalValue || 0} required /></Field>
        <Field label="Valid until"><Input name="validUntil" type="date" /></Field>
        <Field label="Summary" className="md:col-span-2"><Textarea name="summary" placeholder="Scope, deliverables, timeline..." /></Field>
        <Field label="Terms" className="md:col-span-2"><Textarea name="terms" placeholder="Payment terms, cancellation, usage rights..." /></Field>
        <div className="md:col-span-2 flex items-center gap-3">
          <Button type="submit" variant="clay" disabled={pending}>{pending ? "Creating…" : "Create proposal"}</Button>
          {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
        </div>
      </CardBody></Card>
      <p className="text-xs text-muted">Tip: pick a project to prefill client and amount. Client records: {clients.length}.</p>
    </form>
  );
}
