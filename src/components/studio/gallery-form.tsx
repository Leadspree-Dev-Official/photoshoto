"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { createGalleryAction, type GalleryState } from "@/app/studio/galleries/actions";
import type { Project } from "@/lib/types";

export function GalleryForm({ demoMode, projects }: { demoMode: boolean; projects: Project[] }) {
  const [state, action, pending] = useActionState<GalleryState, FormData>(createGalleryAction, {});
  return (
    <Card>
      <CardHeader><CardTitle>New gallery</CardTitle></CardHeader>
      <CardBody>
        <form action={action} className="grid gap-4 md:grid-cols-2">
          <Field label="Title"><Input name="title" required placeholder="Tara & Nikhil — Wedding" /></Field>
          <Field label="Client name"><Input name="clientName" placeholder="Tara & Nikhil" /></Field>
          <Field label="Project">
            <Select name="projectId" defaultValue="">
              <option value="">No project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </Select>
          </Field>
          <Field label="Expires on"><Input name="expiresAt" type="date" /></Field>
          <div className="md:col-span-2 flex items-center gap-3">
            <Button type="submit" variant="clay" disabled={pending || demoMode}>{pending ? "Creating…" : "Create gallery"}</Button>
            {demoMode ? <p className="text-xs text-muted">Connect Supabase to save.</p> : null}
            {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
