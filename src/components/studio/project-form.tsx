"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  createProjectAction,
  updateProjectAction,
  type ProjectFormState,
} from "@/app/studio/projects/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { GENRES, type Package, type Project } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "inquiry", label: "Inquiry" },
  { value: "consultation", label: "Consultation" },
  { value: "proposal", label: "Proposal" },
  { value: "booked", label: "Booked" },
  { value: "pre_shoot", label: "Pre-shoot" },
  { value: "shoot_day", label: "Shoot day" },
  { value: "editing", label: "Editing" },
  { value: "delivery", label: "Delivery" },
  { value: "completed", label: "Completed" },
];

export function ProjectForm({
  mode,
  project,
  clients,
  packages,
  demoMode,
}: {
  mode: "create" | "edit";
  project?: Project;
  clients: { id: string; name: string }[];
  packages: Package[];
  demoMode: boolean;
}) {
  const [state, formAction, pending] = useActionState<
    ProjectFormState,
    FormData
  >(mode === "create" ? createProjectAction : updateProjectAction, {});

  const [packageState, setPackageState] = useState({
    id: project?.packageName ? packages.find((pkg) => pkg.name === project.packageName)?.id ?? "" : "",
    name: project?.packageName ?? "",
    total: project?.totalValue ?? 0,
  });

  const handlePackageChange = (value: string) => {
    const pkg = packages.find((item) => item.id === value);
    setPackageState({
      id: value,
      name: pkg?.name ?? "",
      total: pkg?.price ?? packageState.total,
    });
  };

  return (
    <form action={formAction} className="space-y-6">
      {project ? <input type="hidden" name="projectId" value={project.id} /> : null}

      {demoMode ? (
        <div className="rounded-xl border border-gold/40 bg-[#f9f0de] px-4 py-3 text-sm text-[#6d4f1d]">
          Demo mode — this form previews the real flow, including the
          availability check. Connect Supabase to save projects.
        </div>
      ) : null}

      <div className="paper-card rounded-2xl p-6">
        <h2 className="font-display text-2xl">The shoot</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field label="Project name" error={state.fieldErrors?.title} className="sm:col-span-2">
            <Input
              name="title"
              required
              defaultValue={project?.title}
              placeholder="Naina & Arjun — Udaipur Wedding"
            />
          </Field>

          <Field
            label="Client"
            hint={
              clients.length
                ? undefined
                : "No clients yet — the project can be assigned later."
            }
          >
            <Select name="clientId" defaultValue={project?.clientId ?? ""}>
              <option value="">Not assigned yet</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Genre">
            <Select name="genre" defaultValue={project?.genre ?? "wedding"}>
              {GENRES.map((genre) => (
                <option key={genre.value} value={genre.value}>
                  {genre.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Start date" error={state.fieldErrors?.eventDate}>
            <Input
              type="date"
              name="eventDate"
              required
              defaultValue={project?.eventDate}
            />
          </Field>
          <Field label="End date" error={state.fieldErrors?.eventEndDate} hint="For multi-day events.">
            <Input
              type="date"
              name="eventEndDate"
              defaultValue={project?.eventEndDate ?? ""}
            />
          </Field>

          <Field label="Venue">
            <Input name="venue" defaultValue={project?.venue} placeholder="Jagmandir Island Palace" />
          </Field>
          <Field label="City">
            <Input name="city" defaultValue={project?.city} placeholder="Udaipur" />
          </Field>
        </div>
      </div>

      <div className="paper-card rounded-2xl p-6">
        <h2 className="font-display text-2xl">Value & timing</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field label="Package" hint={packageState.name ? `Base price ${formatCurrency(packageState.total)}` : "Optional — sets the suggested price."}>
            <Select
              name="packageId"
              value={packageState.id}
              onChange={(event) => handlePackageChange(event.target.value)}
            >
              <option value="">Custom / none</option>
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.name} — {formatCurrency(pkg.price)}
                </option>
              ))}
            </Select>
          </Field>
          <input type="hidden" name="packageName" value={packageState.name} />

          <Field label="Total value (₹)">
            <Input
              type="number"
              name="totalValue"
              min={0}
              value={packageState.total}
              onChange={(event) =>
                setPackageState((current) => ({
                  ...current,
                  total: Number(event.target.value) || 0,
                }))
              }
            />
          </Field>

          <Field label="Delivery due" hint="Promised gallery date.">
            <Input type="date" name="deliveryDue" defaultValue={project?.deliveryDue} />
          </Field>
          <Field label="Status">
            <Select name="status" defaultValue={project?.status ?? "consultation"}>
              {STATUS_OPTIONS.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Next action" className="sm:col-span-2">
            <Input
              name="nextAction"
              defaultValue={project?.nextAction}
              placeholder="Send the pre-shoot questionnaire"
            />
          </Field>

          <Field label="Brief notes" className="sm:col-span-2">
            <Textarea
              name="notes"
              defaultValue={project?.notes ?? ""}
              placeholder="Couple prefers documentary coverage; 150 guests; travel by train."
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
        {clients.length ? (
          <p className="text-xs text-muted">
            We check the calendar and hold the date for 48 hours until the
            booking is confirmed.
          </p>
        ) : (
          <p className="text-xs text-muted">
            <Link href="/studio/clients/new" className="link-underline text-clay">
              Add a client
            </Link>{" "}
            first for full history and billing.
          </p>
        )}
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : mode === "create" ? "Create project" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
