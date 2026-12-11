import { describe, expect, it } from "vitest";
import {
  addDays,
  buildMilestoneSchedule,
  markMilestonePaid,
  rescheduleMilestones,
  roundMoney,
  summarizeMilestones,
  validateMilestoneTotal,
} from "@/lib/billing/milestones";
import { calculateInvoiceTotals, amountInWords } from "@/lib/billing/tax";
import {
  dueDateFromTerms,
  financialYear,
  formatInvoiceNumber,
  invoiceStatusFromPayment,
  nextInvoiceNumber,
} from "@/lib/billing/invoice";

const wedding = {
  total: 320000,
  templateId: "wedding_30_40_30",
  contractDate: "2026-11-21",
  eventDate: "2027-03-06",
  deliveryDate: "2027-04-20",
};

describe("milestone schedules", () => {
  it("splits a wedding into 30/40/30 and anchors due dates", () => {
    const milestones = buildMilestoneSchedule(wedding);

    expect(milestones.map((m) => m.amount)).toEqual([96000, 128000, 96000]);
    expect(milestones.map((m) => m.dueDate)).toEqual([
      "2026-11-21",
      "2027-02-04",
      "2027-04-20",
    ]);
    expect(milestones[0].nonRefundable).toBe(true);
    expect(milestones[2].status).toBe("pending");
    expect(validateMilestoneTotal(milestones, 320000)).toEqual({
      valid: true,
      difference: 0,
    });
  });

  it("absorbs rounding in the last milestone without losing a paisa", () => {
    const milestones = buildMilestoneSchedule({
      total: 99999.99,
      parts: [
        { name: "A", percentage: 30, trigger: "contract_signed" },
        { name: "B", percentage: 40, trigger: "days_before_event", offsetDays: 30 },
        { name: "C", percentage: 30, trigger: "delivery_due" },
      ],
      contractDate: "2026-11-21",
      eventDate: "2027-03-06",
      deliveryDate: "2027-04-20",
    });

    const sum = roundMoney(milestones.reduce((total, m) => total + m.amount, 0));
    expect(sum).toBe(99999.99);
  });

  it("builds a portrait schedule with the balance on shoot day", () => {
    const milestones = buildMilestoneSchedule({
      total: 24000,
      templateId: "portrait_50_50",
      contractDate: "2026-12-01",
      eventDate: "2026-12-20",
    });

    expect(milestones.map((m) => m.amount)).toEqual([12000, 12000]);
    expect(milestones[1].dueDate).toBe("2026-12-20");
  });

  it("moves unpaid milestones when the wedding date changes", () => {
    const original = buildMilestoneSchedule(wedding);
    const paid = markMilestonePaid(original, original[0].id, "2026-11-24");
    const moved = rescheduleMilestones(paid, {
      ...wedding,
      eventDate: "2027-03-20",
      deliveryDate: "2027-05-04",
    });

    expect(moved[0].dueDate).toBe("2026-11-21");
    expect(moved[1].dueDate).toBe("2027-02-18");
    expect(moved[2].dueDate).toBe("2027-05-04");
  });

  it("summarises paid, due and outstanding amounts", () => {
    const milestones = markMilestonePaid(
      buildMilestoneSchedule(wedding),
      "ms-1-contract_signed-30",
      "2026-11-24",
    );
    const summary = summarizeMilestones(milestones, "2027-02-10");

    expect(summary.total).toBe(320000);
    expect(summary.paid).toBe(96000);
    expect(summary.due).toBe(128000);
    expect(summary.outstanding).toBe(224000);
    expect(summary.next?.name).toBe("Pre-wedding balance");
  });
});

describe("tax engine", () => {
  const item = {
    id: "line-1",
    description: "Wedding coverage",
    quantity: 1,
    unitPrice: 100000,
    taxRate: 18,
  };

  it("applies CGST/SGST on an intra-state invoice after discount", () => {
    const totals = calculateInvoiceTotals({
      items: [item],
      discountType: "percent",
      discountValue: 10,
      isInterState: false,
    });

    expect(totals.subtotal).toBe(100000);
    expect(totals.discountAmount).toBe(10000);
    expect(totals.taxableAmount).toBe(90000);
    expect(totals.cgst).toBe(8100);
    expect(totals.sgst).toBe(8100);
    expect(totals.igst).toBe(0);
    expect(totals.totalAmount).toBe(106200);
  });

  it("applies IGST on an inter-state invoice", () => {
    const totals = calculateInvoiceTotals({
      items: [item],
      isInterState: true,
    });

    expect(totals.cgst).toBe(0);
    expect(totals.sgst).toBe(0);
    expect(totals.igst).toBe(18000);
    expect(totals.totalAmount).toBe(118000);
  });

  it("unpacks tax-inclusive prices correctly", () => {
    const totals = calculateInvoiceTotals({
      items: [{ ...item, unitPrice: 118000 }],
      taxInclusive: true,
    });

    expect(totals.subtotal).toBe(100000);
    expect(totals.taxAmount).toBe(18000);
    expect(totals.totalAmount).toBe(118000);
  });

  it("applies a discount to the net base of a tax-inclusive invoice", () => {
    const totals = calculateInvoiceTotals({
      items: [{ ...item, unitPrice: 118000 }],
      taxInclusive: true,
      discountType: "percent",
      discountValue: 10,
    });

    expect(totals.taxableAmount).toBe(90000);
    expect(totals.taxAmount).toBe(16200);
    expect(totals.totalAmount).toBe(106200);
  });

  it("handles mixed tax rates and quantity", () => {
    const totals = calculateInvoiceTotals({
      items: [
        { ...item, id: "a", quantity: 2, unitPrice: 50000, taxRate: 18 },
        { ...item, id: "b", quantity: 1, unitPrice: 20000, taxRate: 12 },
      ],
    });

    expect(totals.subtotal).toBe(120000);
    expect(totals.taxAmount).toBe(20400);
    expect(totals.totalAmount).toBe(140400);
  });

  it("rounds off the payable total when requested", () => {
    const totals = calculateInvoiceTotals({
      items: [{ ...item, unitPrice: 999.5, taxRate: 18 }],
      roundOff: true,
    });

    expect(totals.totalAmount).toBe(Math.round(999.5 * 1.18));
    expect(totals.roundOff).toBe(
      roundMoney(Math.round(999.5 * 1.18) - 999.5 * 1.18),
    );
  });

  it("writes Indian rupee amounts in words", () => {
    const words = amountInWords(106200).toLowerCase();
    expect(words).toContain("one lakh six thousand two hundred");
    expect(words).toContain("rupees only");
  });
});

describe("invoice numbering", () => {
  it("uses the April–March financial year", () => {
    expect(financialYear("2026-06-01").short).toBe("2627");
    expect(financialYear("2026-02-01").short).toBe("2526");
    expect(financialYear("2027-04-01").short).toBe("2728");
  });

  it("formats and increments invoice numbers", () => {
    expect(
      formatInvoiceNumber({ fiscalShort: "2627", sequence: 42 }),
    ).toBe("PS-2627-0042");

    expect(nextInvoiceNumber("2026-06-01", "PS-2627-0041")).toBe(
      "PS-2627-0042",
    );
  });

  it("calculates due dates and overdue status", () => {
    expect(dueDateFromTerms("2026-12-01", 7)).toBe("2026-12-08");
    expect(
      invoiceStatusFromPayment({
        total: 1000,
        paid: 0,
        dueDate: "2026-12-01",
        currentStatus: "sent",
        today: "2026-12-07",
      }),
    ).toBe("overdue");
    expect(
      invoiceStatusFromPayment({
        total: 1000,
        paid: 500,
        dueDate: "2026-12-01",
        currentStatus: "sent",
        today: "2026-12-07",
      }),
    ).toBe("partially_paid");
  });

  it("adds days without timezone drift", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});
