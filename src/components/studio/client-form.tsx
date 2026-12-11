"use client";

import { useActionState } from "react";
import {
  createClientAction,
  updateClientAction,
  type ClientFormState,
} from "@/app/studio/clients/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import type { Client } from "@/lib/types";

export function ClientForm({
  client,
  mode,
  demoMode,
}: {
  client?: Client;
  mode: "create" | "edit";
  demoMode: boolean;
}) {
  const [state, formAction, pending] = useActionState<
    ClientFormState,
    FormData
  >(mode === "create" ? createClientAction : updateClientAction, {});

  return (
    <form action={formAction} className="space-y-6">
      {client ? <input type="hidden" name="clientId" value={client.id} /> : null}

      {demoMode ? (
        <div className="rounded-xl border border-gold/40 bg-[#f9f0de] px-4 py-3 text-sm text-[#6d4f1d]">
          Demo mode — this form previews the real flow. Connect Supabase to save
          clients.
        </div>
      ) : null}

      <div className="paper-card rounded-2xl p-6">
        <h2 className="font-display text-2xl">Contact details</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field label="Name" error={state.fieldErrors?.name}>
            <Input
              name="name"
              required
              defaultValue={client?.name}
              placeholder="Naina & Arjun Kapoor"
            />
          </Field>
          <Field label="Company" hint="For commercial clients.">
            <Input
              name="company"
              defaultValue={client?.company}
              placeholder="Kora Eyewear"
            />
          </Field>
          <Field
            label="Email"
            error={state.fieldErrors?.email}
            hint="Used for proposals, invoices and the client portal."
          >
            <Input
              name="email"
              type="email"
              defaultValue={client?.email}
              placeholder="client@example.com"
            />
          </Field>
          <Field label="Phone / WhatsApp">
            <Input
              name="phone"
              defaultValue={client?.phone}
              placeholder="+91 98765 43210"
            />
          </Field>
          <Field label="City">
            <Input
              name="city"
              defaultValue={client?.city}
              placeholder="Mumbai"
            />
          </Field>
          <Field label="GSTIN" hint="Required on B2B invoices.">
            <Input
              name="gstin"
              defaultValue={client?.gstin}
              placeholder="27ABCDE1234F1Z5"
            />
          </Field>
          <Field label="Billing address" className="sm:col-span-2">
            <Textarea
              name="address"
              defaultValue={client?.address}
              className="min-h-20"
              placeholder="Street, area, city, state, PIN"
            />
          </Field>
        </div>
      </div>

      <div className="paper-card rounded-2xl p-6">
        <h2 className="font-display text-2xl">Notes & tags</h2>
        <div className="mt-5 space-y-5">
          <Field
            label="Tags"
            hint="Comma separated — wedding, portrait, referral, priority."
          >
            <Input
              name="tags"
              defaultValue={client?.tags.join(", ")}
              placeholder="wedding, destination, priority"
            />
          </Field>
          <Field label="Notes" hint="Anything the team should know before a call.">
            <Textarea
              name="notes"
              defaultValue={client?.notes}
              placeholder="Prefers WhatsApp. Two children, ages 4 and 7."
            />
          </Field>
        </div>
      </div>

      {state.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          {mode === "create"
            ? "The client is created in your studio only."
            : "Changes are visible to your team immediately."}
        </p>
        <Button type="submit" size="lg" disabled={pending}>
          {pending
            ? "Saving…"
            : mode === "create"
              ? "Create client"
              : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
