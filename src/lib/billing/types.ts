import type { Milestone, MilestoneTrigger, InvoiceLineItem } from "../types";

export interface MilestoneTemplatePart {
  name: string;
  percentage: number;
  trigger: MilestoneTrigger;
  offsetDays?: number;
  nonRefundable?: boolean;
}

export interface MilestoneTemplate {
  id: string;
  name: string;
  description: string;
  parts: MilestoneTemplatePart[];
}

export interface BuildMilestoneInput {
  total: number;
  templateId?: string;
  parts?: MilestoneTemplatePart[];
  contractDate?: string;
  eventDate?: string;
  deliveryDate?: string;
  fixedDates?: Record<number, string>;
}

export interface TaxLineResult {
  item: InvoiceLineItem;
  gross: number;
  net: number;
  discount: number;
  taxable: number;
  tax: number;
  total: number;
}

export interface InvoiceTotals {
  lines: TaxLineResult[];
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  taxAmount: number;
  totalAmount: number;
  roundOff: number;
}

export interface MilestoneSummary {
  total: number;
  paid: number;
  due: number;
  upcoming: number;
  outstanding: number;
  next?: Milestone;
}
