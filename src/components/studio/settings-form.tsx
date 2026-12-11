"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { updateStudioSettingsAction, type SettingsState } from "@/app/studio/settings/actions";

export function SettingsForm({ studio, demoMode }: { studio: any; demoMode: boolean }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(updateStudioSettingsAction, {});
  return (
    <form action={action} className="space-y-6">
      {demoMode ? <div className="rounded-xl border border-gold/40 bg-[#f9f0de] px-4 py-3 text-sm text-[#6d4f1d]">Demo mode — connect Supabase to save settings.</div> : null}
      <Card>
        <CardHeader><CardTitle>Studio profile</CardTitle></CardHeader>
        <CardBody className="grid gap-5 md:grid-cols-2">
          <Field label="Studio name"><Input name="name" defaultValue={studio.name} required /></Field>
          <Field label="Owner name"><Input name="ownerName" defaultValue={studio.owner_name || ""} /></Field>
          <Field label="Tagline" className="md:col-span-2"><Input name="tagline" defaultValue={studio.tagline || ""} /></Field>
          <Field label="Bio" className="md:col-span-2"><Textarea name="bio" defaultValue={studio.bio || ""} /></Field>
          <Field label="Email"><Input name="email" type="email" defaultValue={studio.email || ""} /></Field>
          <Field label="Phone"><Input name="phone" defaultValue={studio.phone || ""} /></Field>
          <Field label="Public email"><Input name="publicEmail" type="email" defaultValue={studio.public_email || studio.email || ""} /></Field>
          <Field label="Public phone"><Input name="publicPhone" defaultValue={studio.public_phone || studio.phone || ""} /></Field>
          <Field label="City"><Input name="city" defaultValue={studio.city || ""} /></Field>
          <Field label="State"><Input name="state" defaultValue={studio.state || ""} /></Field>
          <Field label="Genres (comma separated)"><Input name="genres" defaultValue={(studio.genres || []).join(", ")} /></Field>
          <Field label="Service areas (comma separated)"><Input name="serviceAreas" defaultValue={(studio.service_areas || []).join(", ")} /></Field>
          <Field label="Languages (comma separated)"><Input name="languages" defaultValue={(studio.languages || []).join(", ")} /></Field>
          <Field label="Team size"><Input name="teamSize" type="number" min={1} defaultValue={studio.team_size || 1} /></Field>
          <div className="md:col-span-2 flex items-center gap-3">
            <Button type="submit" variant="clay" disabled={pending}>{pending ? "Saving…" : "Save settings"}</Button>
            {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
            {state.message ? <p className="text-sm text-sage">{state.message}</p> : null}
          </div>
        </CardBody>
      </Card>
    </form>
  );
}
