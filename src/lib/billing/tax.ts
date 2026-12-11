import type { InvoiceLineItem } from "../types";
import type { InvoiceTotals, TaxLineResult } from "./types";
import { roundMoney } from "./milestones";

export interface CalculateTotalsInput {
  items: InvoiceLineItem[];
  discountType?: "percent" | "flat";
  discountValue?: number;
  taxType?: "GST" | "VAT" | "Tax";
  taxInclusive?: boolean;
  isInterState?: boolean;
  roundOff?: boolean;
}

/**
 * Line-level tax, discount and GST split.
 *
 * Prices are treated as tax-exclusive unless `taxInclusive` is set. Inclusive
 * prices are converted to a net amount first, so discounts and GST are always
 * calculated on the same taxable base. This matters in India, where a discount
 * applied after GST would overstate the tax liability.
 */
export function calculateInvoiceTotals({
  items,
  discountType = "flat",
  discountValue = 0,
  taxType = "GST",
  taxInclusive = false,
  isInterState = false,
  roundOff = false,
}: CalculateTotalsInput): InvoiceTotals {
  const lines: TaxLineResult[] = items.map((item) => {
    const quantity = Math.max(0, Number(item.quantity) || 0);
    const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
    const rate = Math.max(0, Number(item.taxRate) || 0);
    const gross = roundMoney(quantity * unitPrice);
    const net = taxInclusive
      ? roundMoney(gross / (1 + rate / 100))
      : gross;
    const tax = taxInclusive
      ? roundMoney(gross - net)
      : roundMoney(net * (rate / 100));

    return {
      item,
      gross,
      net,
      discount: 0,
      taxable: net,
      tax,
      total: roundMoney(net + tax),
    };
  });

  const subtotal = roundMoney(lines.reduce((sum, line) => sum + line.net, 0));
  const requestedDiscount =
    discountType === "percent"
      ? (subtotal * Math.max(0, discountValue)) / 100
      : Math.max(0, discountValue);
  const discountAmount = roundMoney(Math.min(subtotal, requestedDiscount));

  // Allocate the invoice-level discount proportionally to each line so the
  // GST split stays correct. The last line absorbs rounding.
  let allocatedDiscount = 0;
  lines.forEach((line, index) => {
    const isLast = index === lines.length - 1;
    const share =
      subtotal > 0
        ? isLast
          ? roundMoney(discountAmount - allocatedDiscount)
          : roundMoney((discountAmount * line.net) / subtotal)
        : 0;
    allocatedDiscount = roundMoney(allocatedDiscount + share);
    const taxable = roundMoney(Math.max(0, line.net - share));
    const rate = Math.max(0, Number(line.item.taxRate) || 0);
    const tax = roundMoney(taxable * (rate / 100));
    line.discount = share;
    line.taxable = taxable;
    line.tax = tax;
    line.total = roundMoney(taxable + tax);
  });

  const taxableAmount = roundMoney(
    lines.reduce((sum, line) => sum + line.taxable, 0),
  );
  const taxAmount = roundMoney(
    lines.reduce((sum, line) => sum + line.tax, 0),
  );

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (taxType === "GST") {
    if (isInterState) {
      igst = taxAmount;
    } else {
      cgst = roundMoney(taxAmount / 2);
      sgst = roundMoney(taxAmount - cgst);
    }
  }

  const exactTotal = roundMoney(taxableAmount + taxAmount);
  const roundedTotal = roundOff ? Math.round(exactTotal) : exactTotal;
  const rounding = roundMoney(roundedTotal - exactTotal);

  return {
    lines,
    subtotal,
    discountAmount,
    taxableAmount,
    cgst,
    sgst,
    igst,
    taxAmount,
    totalAmount: roundMoney(roundedTotal),
    roundOff: rounding,
  };
}

export function amountInWords(amount: number, currency = "INR"): string {
  const units = [
    "",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen",
  ];
  const tens = [
    "",
    "",
    "twenty",
    "thirty",
    "forty",
    "fifty",
    "sixty",
    "seventy",
    "eighty",
    "ninety",
  ];

  const twoDigits = (n: number): string => {
    if (n < 20) return units[n];
    const t = Math.floor(n / 10);
    const u = n % 10;
    return `${tens[t]}${u ? ` ${units[u]}` : ""}`;
  };

  const threeDigits = (n: number): string => {
    const h = Math.floor(n / 100);
    const rest = n % 100;
    return `${h ? `${units[h]} hundred` : ""}${h && rest ? " " : ""}${
      rest ? twoDigits(rest) : ""
    }`;
  };

  const whole = Math.floor(Math.abs(amount));
  const paise = Math.round((Math.abs(amount) - whole) * 100);
  const parts: string[] = [];
  const crore = Math.floor(whole / 10_000_000);
  const lakh = Math.floor((whole % 10_000_000) / 100_000);
  const thousand = Math.floor((whole % 100_000) / 1_000);
  const hundred = whole % 1_000;

  if (crore) parts.push(`${threeDigits(crore)} crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} thousand`);
  if (hundred) parts.push(threeDigits(hundred));

  const currencyName = currency === "INR" ? "rupees" : currency;
  const words = parts.join(" ").trim() || "zero";
  const fraction = paise ? ` and ${twoDigits(paise)} paise` : "";

  return `${words} ${currencyName}${fraction} only`
    .replace(/\s+/g, " ")
    .replace(/^./, (char) => char.toUpperCase());
}
