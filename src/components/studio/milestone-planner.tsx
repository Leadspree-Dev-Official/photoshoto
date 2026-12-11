"use client";

import { useMemo, useState } from "react";
import {
  CUSTOM_MILESTONE_PARTS,
  MILESTONE_TEMPLATES,
  buildMilestoneSchedule,
  summarizeMilestones,
} from "@/lib/billing/milestones";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { MilestoneTrigger } from "@/lib/types";

const TRIGGER_LABEL: Record<MilestoneTrigger, string> = {
  contract_signed: "on contract signing",
  days_before_event: "before the event",
  event_day: "on shoot day",
  delivery_due: "on delivery",
  fixed_date: "fixed date",
};

export function MilestonePlanner({
  total,
  currency,
  defaultEventDate,
  defaultDeliveryDate,
  clientName,
}: {
  total: number;
  currency: string;
  defaultEventDate?: string;
  defaultDeliveryDate?: string;
  clientName?: string;
}) {
  const [templateId, setTemplateId] = useState("wedding_30_40_30");
  const [eventDate, setEventDate] = useState(defaultEventDate || "");
  const [deliveryDate, setDeliveryDate] = useState(defaultDeliveryDate || "");
  const [contractDate, setContractDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [notes, setNotes] = useState("");

  const milestones = useMemo(
    () =>
      buildMilestoneSchedule({
        total,
        templateId: templateId === "custom" ? undefined : templateId,
        parts: templateId === "custom" ? CUSTOM_MILESTONE_PARTS : undefined,
        contractDate: contractDate || undefined,
        eventDate: eventDate || undefined,
        deliveryDate: deliveryDate || undefined,
      }),
    [total, templateId, contractDate, eventDate, deliveryDate],
  );

  const summary = useMemo(() => summarizeMilestones(milestones), [milestones]);

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Milestone planner</CardTitle>
          <p className="mt-1 text-xs text-muted">
            Photography-first schedules anchored to your contract, shoot and
            delivery dates. Paid milestones never move.
          </p>
        </div>
        <Badge tone="clay">
          {summary.paid === 0
            ? `${milestones.length} milestones`
            : `${formatCurrency(summary.paid, currency)} collected`}
        </Badge>
      </CardHeader>
      <CardBody className="space-y-6">
        <input type="hidden" name="milestoneTemplate" value={templateId} />
        <input type="hidden" name="contractDate" value={contractDate} />
        <input type="hidden" name="eventDate" value={eventDate} />
        <input type="hidden" name="deliveryDate" value={deliveryDate} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Contract / booking date">
            <Input
              type="date"
              value={contractDate}
              onChange={(event) => setContractDate(event.target.value)}
            />
          </Field>
          <Field label="Event date">
            <Input
              type="date"
              value={eventDate}
              onChange={(event) => setEventDate(event.target.value)}
            />
          </Field>
          <Field label="Delivery due">
            <Input
              type="date"
              value={deliveryDate}
              onChange={(event) => setDeliveryDate(event.target.value)}
            />
          </Field>
        </div>

        <div className="space-y-2">
          {MILESTONE_TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => setTemplateId(template.id)}
              className={`flex w-full items-start justify-between gap-3 rounded-xl border px-4 py-3 text-left transition ${
                templateId === template.id
                  ? "border-clay bg-clay/5"
                  : "border-line bg-white/60 hover:border-clay/40"
              }`}
            >
              <div>
                <p className="text-sm font-medium">{template.name}</p>
                <p className="mt-0.5 text-xs text-muted">{template.description}</p>
              </div>
              <span className="mt-0.5 text-xs font-medium text-clay">
                {template.parts.length
                  ? template.parts.map((part) => `${part.percentage}%`).join(" · ")
                  : "custom"}
              </span>
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-line">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-paper-deep/60 text-left text-[0.65rem] uppercase tracking-[0.14em] text-muted">
                <th className="px-4 py-2.5 font-semibold">Milestone</th>
                <th className="px-4 py-2.5 font-semibold">Trigger</th>
                <th className="px-4 py-2.5 font-semibold">Due</th>
                <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {milestones.map((milestone) => (
                <tr key={milestone.id} className="border-b border-line/60 last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-medium">{milestone.name}</p>
                    {milestone.nonRefundable ? (
                      <span className="text-xs text-clay">non-refundable retainer</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {TRIGGER_LABEL[milestone.trigger]}
                    {milestone.offsetDays
                      ? ` (${milestone.offsetDays}d)`
                      : ""}
                  </td>
                  <td className="px-4 py-3 text-xs">{formatDate(milestone.dueDate)}</td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-medium">
                      {formatCurrency(milestone.amount, currency)}
                    </span>
                    <span className="ml-2 text-xs text-muted">
                      {milestone.percentage}%
                    </span>
                  </td>
                </tr>
              ))}
              {!milestones.length ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-sm text-muted">
                    Enter an amount and dates to build a schedule.
                  </td>
                </tr>
              ) : null}
            </tbody>
            <tfoot>
              <tr className="bg-paper-deep/40">
                <td colSpan={3} className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  Scheduled total
                </td>
                <td className="px-4 py-3 text-right font-display text-lg">
                  {formatCurrency(summary.total, currency)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Payment terms / notes"
            hint="Shown on the invoice and in reminders."
          >
            <Textarea
              name="terms"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Retainer is non-refundable. Reschedule once at no cost with 14 days' notice."
            />
          </Field>
          <div className="rounded-xl bg-paper-deep/50 p-4 text-xs leading-relaxed text-ink-soft">
            <p className="font-semibold uppercase tracking-[0.14em] text-clay">
              Summary
            </p>
            <p className="mt-2">
              Total <strong>{formatCurrency(summary.total, currency)}</strong> across{" "}
              {milestones.length} milestones for {clientName || "the client"}.
            </p>
            <p className="mt-1">
              Reminders go out 7 days before, on the due date, and 3 and 7 days
              after if unpaid.
            </p>
            <Button
              type="submit"
              variant="clay"
              className="mt-3 w-full"
              disabled={!milestones.length}
            >
              Use this schedule & create invoice
            </Button>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
