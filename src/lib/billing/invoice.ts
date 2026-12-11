import { addDays, formatDateOnly, parseDateOnly } from "./milestones";

export const INVOICE_PREFIX = "PS";

/**
 * Indian financial year runs April–March. A February invoice belongs to the
 * previous year's series.
 */
export function financialYear(
  value: string | Date,
  startMonth = 4,
): { startYear: number; endYear: number; label: string; short: string } {
  const date = typeof value === "string" ? parseDateOnly(value) : value;
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const startYear = month >= startMonth ? year : year - 1;
  const endYear = startYear + 1;
  return {
    startYear,
    endYear,
    label: `${startYear}-${String(endYear).slice(-2)}`,
    short: `${String(startYear).slice(-2)}${String(endYear).slice(-2)}`,
  };
}

export function formatInvoiceNumber({
  fiscalShort,
  sequence,
  prefix = INVOICE_PREFIX,
  pad = 4,
}: {
  fiscalShort: string;
  sequence: number;
  prefix?: string;
  pad?: number;
}): string {
  return `${prefix}-${fiscalShort}-${String(sequence).padStart(pad, "0")}`;
}

export function nextInvoiceNumber(
  date: string | Date,
  lastNumber?: string,
  prefix = INVOICE_PREFIX,
): string {
  const fy = financialYear(date);
  const lastSequence = lastNumber
    ? Number(lastNumber.match(/(\d+)$/)?.[1] || 0)
    : 0;
  return formatInvoiceNumber({
    fiscalShort: fy.short,
    sequence: lastSequence + 1,
    prefix,
  });
}

export function dueDateFromTerms(issueDate: string, days = 7): string {
  return addDays(formatDateOnly(parseDateOnly(issueDate)), days);
}

export function isInvoiceOverdue(
  dueDate: string,
  status: string,
  today = formatDateOnly(new Date()),
): boolean {
  return (
    dueDate < today &&
    status !== "paid" &&
    status !== "void" &&
    status !== "refunded"
  );
}

export function invoiceStatusFromPayment({
  total,
  paid,
  dueDate,
  currentStatus,
  today = formatDateOnly(new Date()),
}: {
  total: number;
  paid: number;
  dueDate: string;
  currentStatus: string;
  today?: string;
}) {
  if (currentStatus === "void" || currentStatus === "refunded") {
    return currentStatus;
  }
  if (paid >= total - 0.01) return "paid";
  if (paid > 0) return "partially_paid";
  if (dueDate < today) return "overdue";
  return currentStatus === "draft" ? "draft" : "sent";
}
