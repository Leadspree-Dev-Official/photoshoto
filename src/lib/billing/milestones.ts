import type { Milestone, MilestoneTrigger } from "../types";
import type {
  BuildMilestoneInput,
  MilestoneSummary,
  MilestoneTemplate,
  MilestoneTemplatePart,
} from "./types";

const DAY_MS = 86_400_000;

/** The editable default used when a photographer picks "Custom schedule". */
export const CUSTOM_MILESTONE_PARTS: MilestoneTemplatePart[] = [
  {
    name: "Booking retainer",
    percentage: 40,
    trigger: "contract_signed",
    nonRefundable: true,
  },
  { name: "Shoot-day balance", percentage: 30, trigger: "event_day" },
  { name: "Delivery balance", percentage: 30, trigger: "delivery_due" },
];

export const MILESTONE_TEMPLATES: MilestoneTemplate[] = [
  {
    id: "wedding_30_40_30",
    name: "Wedding · 30 / 40 / 30",
    description:
      "Retainer on signing, mid-payment 30 days before the wedding, balance on delivery.",
    parts: [
      {
        name: "Booking retainer",
        percentage: 30,
        trigger: "contract_signed",
        nonRefundable: true,
      },
      {
        name: "Pre-wedding balance",
        percentage: 40,
        trigger: "days_before_event",
        offsetDays: 30,
      },
      {
        name: "Final delivery",
        percentage: 30,
        trigger: "delivery_due",
      },
    ],
  },
  {
    id: "wedding_50_50",
    name: "Wedding · 50 / 50",
    description:
      "Half on booking, half seven days before the wedding. Common for shorter celebrations.",
    parts: [
      {
        name: "Booking retainer",
        percentage: 50,
        trigger: "contract_signed",
        nonRefundable: true,
      },
      {
        name: "Balance before wedding",
        percentage: 50,
        trigger: "days_before_event",
        offsetDays: 7,
      },
    ],
  },
  {
    id: "portrait_50_50",
    name: "Portrait · 50 / 50",
    description: "Half to hold the session date, half on shoot day.",
    parts: [
      {
        name: "Session retainer",
        percentage: 50,
        trigger: "contract_signed",
        nonRefundable: true,
      },
      {
        name: "Shoot-day balance",
        percentage: 50,
        trigger: "event_day",
      },
    ],
  },
  {
    id: "commercial_50_50",
    name: "Commercial · 50 / 50",
    description: "Half on signing, half on delivery and licence handover.",
    parts: [
      {
        name: "Production advance",
        percentage: 50,
        trigger: "contract_signed",
        nonRefundable: true,
      },
      {
        name: "Delivery balance",
        percentage: 50,
        trigger: "delivery_due",
      },
    ],
  },
  {
    id: "full_on_booking",
    name: "Full payment on booking",
    description: "For mini-sessions and low-ticket shoots.",
    parts: [
      {
        name: "Full payment",
        percentage: 100,
        trigger: "contract_signed",
      },
    ],
  },
  {
    id: "custom",
    name: "Custom schedule",
    description: "Build your own percentages, dates and triggers.",
    parts: [],
  },
];

export const DEFAULT_DELIVERY_OFFSET_DAYS = 30;

/** Money is always rounded to two decimals at the boundary. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Date-only values (`YYYY-MM-DD`) are treated as UTC to avoid timezone drift. */
export function parseDateOnly(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, (month || 1) - 1, day || 1));
}

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(value: string, days: number): string {
  const date = parseDateOnly(value);
  return formatDateOnly(new Date(date.getTime() + days * DAY_MS));
}

export function subtractDays(value: string, days: number): string {
  return addDays(value, -days);
}

export function todayDateOnly(now = new Date()): string {
  return formatDateOnly(
    new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())),
  );
}

export function getMilestoneTemplate(templateId?: string) {
  return (
    MILESTONE_TEMPLATES.find((template) => template.id === templateId) ??
    MILESTONE_TEMPLATES[0]
  );
}

/**
 * Turns a percentage template into concrete milestones.
 *
 * The last milestone absorbs any rounding difference so the schedule always
 * sums exactly to the invoice total. Due dates are anchored to the contract,
 * event or delivery date instead of being fixed at creation time.
 */
export function buildMilestoneSchedule({
  total,
  templateId,
  parts,
  contractDate,
  eventDate,
  deliveryDate,
  fixedDates = {},
}: BuildMilestoneInput): Milestone[] {
  const template = getMilestoneTemplate(templateId);
  const chosenParts = (parts ?? template.parts).filter(
    (part) => Number.isFinite(part.percentage) && part.percentage > 0,
  );

  if (!chosenParts.length || total <= 0) return [];

  const baseDate = contractDate || todayDateOnly();
  const resolvedDelivery =
    deliveryDate ||
    (eventDate ? addDays(eventDate, DEFAULT_DELIVERY_OFFSET_DAYS) : baseDate);

  let allocated = 0;

  return chosenParts.map((part, index) => {
    const isLast = index === chosenParts.length - 1;
    const amount = isLast
      ? roundMoney(total - allocated)
      : roundMoney((total * part.percentage) / 100);
    allocated = roundMoney(allocated + amount);

    const dueDate = resolveDueDate({
      trigger: part.trigger,
      offsetDays: part.offsetDays,
      baseDate,
      eventDate,
      deliveryDate: resolvedDelivery,
      fixedDate: fixedDates[index],
    });

    return {
      id: `ms-${index + 1}-${part.trigger}-${part.percentage}`,
      name: part.name,
      amount,
      percentage: part.percentage,
      dueDate,
      trigger: part.trigger,
      offsetDays: part.offsetDays,
      status: "pending",
      nonRefundable: Boolean(part.nonRefundable),
    } satisfies Milestone;
  });
}

function resolveDueDate({
  trigger,
  offsetDays,
  baseDate,
  eventDate,
  deliveryDate,
  fixedDate,
}: {
  trigger: MilestoneTrigger;
  offsetDays?: number;
  baseDate: string;
  eventDate?: string;
  deliveryDate: string;
  fixedDate?: string;
}): string {
  switch (trigger) {
    case "contract_signed":
      return baseDate;
    case "event_day":
      return eventDate || baseDate;
    case "delivery_due":
      return deliveryDate;
    case "days_before_event":
      return eventDate ? subtractDays(eventDate, offsetDays ?? 0) : baseDate;
    case "fixed_date":
      return fixedDate || baseDate;
    default:
      return baseDate;
  }
}

/**
 * A wedding date change should move every unpaid milestone with it. Paid
 * milestones are history and must never be rewritten.
 */
export function rescheduleMilestones(
  milestones: Milestone[],
  { contractDate, eventDate, deliveryDate }: BuildMilestoneInput,
): Milestone[] {
  const baseDate = contractDate || todayDateOnly();
  const resolvedDelivery =
    deliveryDate ||
    (eventDate ? addDays(eventDate, DEFAULT_DELIVERY_OFFSET_DAYS) : baseDate);

  return milestones.map((milestone) => {
    if (milestone.status === "paid" || milestone.status === "waived") {
      return milestone;
    }
    return {
      ...milestone,
      dueDate: resolveDueDate({
        trigger: milestone.trigger,
        offsetDays: milestone.offsetDays,
        baseDate,
        eventDate,
        deliveryDate: resolvedDelivery,
      }),
    };
  });
}

export function markMilestonePaid(
  milestones: Milestone[],
  milestoneId: string,
  paidDate = todayDateOnly(),
): Milestone[] {
  return milestones.map((milestone) =>
    milestone.id === milestoneId
      ? { ...milestone, status: "paid" as const, paidAt: paidDate }
      : milestone,
  );
}

export function summarizeMilestones(
  milestones: Milestone[],
  today = todayDateOnly(),
): MilestoneSummary {
  const total = roundMoney(
    milestones.reduce((sum, milestone) => sum + milestone.amount, 0),
  );
  const paid = roundMoney(
    milestones
      .filter((milestone) => milestone.status === "paid")
      .reduce((sum, milestone) => sum + milestone.amount, 0),
  );
  const due = roundMoney(
    milestones
      .filter(
        (milestone) =>
          milestone.status === "due" ||
          (milestone.status === "pending" && milestone.dueDate <= today),
      )
      .reduce((sum, milestone) => sum + milestone.amount, 0),
  );
  const next = [...milestones]
    .filter((milestone) => milestone.status !== "paid" && milestone.status !== "waived")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  return {
    total,
    paid,
    due,
    upcoming: roundMoney(Math.max(0, total - paid - due)),
    outstanding: roundMoney(Math.max(0, total - paid)),
    next,
  };
}

export function validateMilestoneTotal(
  milestones: Milestone[],
  total: number,
): { valid: boolean; difference: number } {
  const scheduled = roundMoney(
    milestones.reduce((sum, milestone) => sum + milestone.amount, 0),
  );
  const difference = roundMoney(scheduled - total);
  return { valid: Math.abs(difference) < 0.01, difference };
}

/**
 * Default trigger for a newly added custom milestone. Keeps the UI honest:
 * a new line starts at "full payment on booking" until the photographer
 * chooses a better anchor.
 */
export function createMilestoneFromPercentage(
  name: string,
  percentage: number,
  total: number,
  dueDate: string,
): Milestone {
  return {
    id: `ms-custom-${Date.now()}`,
    name,
    amount: roundMoney((total * percentage) / 100),
    percentage,
    dueDate,
    trigger: "fixed_date",
    status: "pending",
    nonRefundable: false,
  };
}
