"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  CUSTOM_MILESTONE_PARTS,
  addDays,
  buildMilestoneSchedule,
  todayDateOnly,
} from "@/lib/billing/milestones";
import { calculateInvoiceTotals } from "@/lib/billing/tax";

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.");

const invoiceSchema = z.object({
  projectId: z.string().uuid("Choose a project."),
  description: z.string().min(2, "Describe the work.").max(300),
  unitPrice: z.coerce.number().min(1, "Enter an amount."),
  taxInclusive: z.string().optional(),
  isInterstate: z.string().optional(),
  milestoneTemplate: z.string().min(1).default("wedding_30_40_30"),
  contractDate: z.union([dateString, z.literal("")]).optional(),
  eventDate: z.union([dateString, z.literal("")]).optional(),
  deliveryDate: z.union([dateString, z.literal("")]).optional(),
  notes: z.string().max(2000).optional(),
  terms: z.string().max(2000).optional(),
});

export interface InvoiceFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  message?: string;
}

export async function createInvoiceAction(
  _prevState: InvoiceFormState,
  formData: FormData,
): Promise<InvoiceFormState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) {
    return {
      error:
        "Connect Supabase and sign in to create invoices. In demo mode this form is a preview.",
    };
  }

  const parsed = invoiceSchema.safeParse({
    projectId: formData.get("projectId") ?? "",
    description: formData.get("description") ?? "",
    unitPrice: formData.get("unitPrice") ?? 0,
    taxInclusive: formData.get("taxInclusive") || undefined,
    isInterstate: formData.get("isInterstate") || undefined,
    milestoneTemplate: formData.get("milestoneTemplate") || "wedding_30_40_30",
    contractDate: formData.get("contractDate") || undefined,
    eventDate: formData.get("eventDate") || undefined,
    deliveryDate: formData.get("deliveryDate") || undefined,
    notes: formData.get("notes") || undefined,
    terms: formData.get("terms") || undefined,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const data = parsed.data;

  const { data: project } = await supabase
    .from("projects")
    .select("id, client_id, event_date, delivery_due, currency, city")
    .eq("studio_id", context.studio.id)
    .eq("id", data.projectId)
    .maybeSingle();

  if (!project) {
    return { error: "That project no longer exists. Refresh and try again." };
  }

  const taxInclusive = data.taxInclusive === "on";
  const isInterstate = data.isInterstate === "on";

  const totals = calculateInvoiceTotals({
    items: [
      {
        id: "line-1",
        description: data.description,
        quantity: 1,
        unitPrice: data.unitPrice,
        taxRate: 18,
        hsnSac: "998381",
      },
    ],
    discountType: "flat",
    discountValue: 0,
    taxType: "GST",
    taxInclusive,
    isInterState: isInterstate,
  });

  const isCustom = data.milestoneTemplate === "custom";
  const milestones = buildMilestoneSchedule({
    total: totals.totalAmount,
    templateId: isCustom ? undefined : data.milestoneTemplate,
    parts: isCustom ? CUSTOM_MILESTONE_PARTS : undefined,
    contractDate: data.contractDate || undefined,
    eventDate: data.eventDate || project.event_date || undefined,
    deliveryDate: data.deliveryDate || project.delivery_due || undefined,
  });

  if (!milestones.length) {
    return {
      error:
        "This schedule has no milestones. Choose a template or add a payment date.",
    };
  }

  const issueDate = todayDateOnly();
  const dueDate = addDays(issueDate, 7);

  const { data: invoiceId, error } = await supabase.rpc(
    "create_invoice_with_milestones",
    {
      p_studio: context.studio.id,
      p_project: project.id,
      p_client: project.client_id,
      p_issue_date: issueDate,
      p_due_date: dueDate,
      p_currency: project.currency || context.studio.currency,
      p_items: [
        {
          id: "line-1",
          description: data.description,
          quantity: 1,
          unitPrice: data.unitPrice,
          taxRate: 18,
          hsnSac: "998381",
        },
      ],
      p_discount_type: "flat",
      p_discount_value: 0,
      p_tax_type: "GST",
      p_tax_inclusive: taxInclusive,
      p_is_interstate: isInterstate,
      p_place_of_supply: project.city || context.studio.city || null,
      p_subtotal: totals.subtotal,
      p_discount_amount: totals.discountAmount,
      p_tax_amount: totals.taxAmount,
      p_total_amount: totals.totalAmount,
      p_cgst: totals.cgst,
      p_sgst: totals.sgst,
      p_igst: totals.igst,
      p_notes: data.notes || null,
      p_terms:
        data.terms ||
        "Payment due by the date shown. GST as applicable. Retainer is non-refundable.",
      p_template_id: "milestone-modern",
      p_milestones: milestones.map((milestone) => ({
        name: milestone.name,
        amount: milestone.amount,
        percentage: milestone.percentage,
        dueDate: milestone.dueDate,
        trigger: milestone.trigger,
        offsetDays: milestone.offsetDays ?? null,
        nonRefundable: milestone.nonRefundable,
      })),
    },
  );

  if (error || !invoiceId) {
    return { error: error?.message || "Could not create the invoice." };
  }

  revalidatePath("/studio/billing");
  revalidatePath("/studio");
  redirect(`/studio/billing/${invoiceId}`);
}

const sendSchema = z.object({
  invoiceId: z.string().uuid(),
});

export async function markInvoiceSentAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const parsed = sendSchema.safeParse({ invoiceId: formData.get("invoiceId") || "" });
  if (!parsed.success) return;

  await supabase.rpc("mark_invoice_sent", {
    p_studio: context.studio.id,
    p_invoice: parsed.data.invoiceId,
  });
  revalidatePath("/studio/billing");
  revalidatePath(`/studio/billing/${parsed.data.invoiceId}`);
  revalidatePath("/studio");
}

export async function voidInvoiceAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const parsed = sendSchema.safeParse({ invoiceId: formData.get("invoiceId") || "" });
  if (!parsed.success) return;

  await supabase.rpc("void_invoice", {
    p_studio: context.studio.id,
    p_invoice: parsed.data.invoiceId,
  });
  revalidatePath("/studio/billing");
  revalidatePath(`/studio/billing/${parsed.data.invoiceId}`);
  revalidatePath("/studio");
}

export async function sendInvoiceEmailAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const parsed = sendSchema.safeParse({ invoiceId: formData.get("invoiceId") || "" });
  if (!parsed.success) return;

  const { data: token } = await supabase.rpc("mark_invoice_sent", {
    p_studio: context.studio.id,
    p_invoice: parsed.data.invoiceId,
  });

  const { data: invoice } = await supabase
    .from("invoices")
    .select("number, currency, total_amount, balance_due, due_date, public_token, clients(name,email)")
    .eq("studio_id", context.studio.id)
    .eq("id", parsed.data.invoiceId)
    .maybeSingle<any>();

  const to = invoice?.clients?.email;
  const shareToken = invoice?.public_token || token;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const link = `${appUrl}/invoice/${shareToken}`;

  if (to && shareToken) {
    const { sendEmail, escapeHtml } = await import("@/lib/email");
    await sendEmail({
      to,
      subject: `Invoice ${invoice?.number || ""} from ${context.studio.name}`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.5;color:#1a1a1a">
        <h2 style="margin:0 0 8px">Invoice ${escapeHtml(invoice?.number || "")}</h2>
        <p>Hi ${escapeHtml(invoice?.clients?.name || "there")},</p>
        <p>${escapeHtml(context.studio.name)} has shared an invoice for <strong>${escapeHtml(String(invoice?.currency || "INR"))} ${Number(invoice?.total_amount || 0).toLocaleString("en-IN")}</strong>.</p>
        <p>Balance due: <strong>${Number(invoice?.balance_due || 0).toLocaleString("en-IN")}</strong>${invoice?.due_date ? ` · Due ${escapeHtml(String(invoice.due_date))}` : ""}</p>
        <p><a href="${link}" style="display:inline-block;padding:10px 16px;background:#a9562b;color:#fff;text-decoration:none;border-radius:999px">View invoice</a></p>
        <p style="color:#666;font-size:12px">If the button doesn't work, open: ${link}</p>
      </div>`,
      text: `Invoice ${invoice?.number || ""} from ${context.studio.name}. View: ${link}`,
    });
  }

  revalidatePath("/studio/billing");
  revalidatePath(`/studio/billing/${parsed.data.invoiceId}`);
  revalidatePath("/studio");
}

const paymentSchema = z.object({
  invoiceId: z.string().uuid(),
  amount: z.coerce.number().positive("Enter an amount."),
  method: z.enum(["upi", "bank_transfer", "cash", "card", "razorpay", "other"]).default("upi"),
  reference: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
  milestoneId: z.string().uuid().optional().or(z.literal("")),
  paidAt: z.string().optional(),
});

export async function recordPaymentAction(
  _prev: InvoiceFormState,
  formData: FormData,
): Promise<InvoiceFormState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase and sign in to record payments." };
  const parsed = paymentSchema.safeParse({
    invoiceId: formData.get("invoiceId") || "",
    amount: formData.get("amount") || 0,
    method: formData.get("method") || "upi",
    reference: formData.get("reference") || undefined,
    notes: formData.get("notes") || undefined,
    milestoneId: formData.get("milestoneId") || undefined,
    paidAt: formData.get("paidAt") || undefined,
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const { error } = await supabase.rpc("record_payment", {
    p_studio: context.studio.id,
    p_invoice: parsed.data.invoiceId,
    p_amount: parsed.data.amount,
    p_method: parsed.data.method,
    p_reference: parsed.data.reference || null,
    p_notes: parsed.data.notes || null,
    p_milestone: parsed.data.milestoneId || null,
    p_paid_at: parsed.data.paidAt ? new Date(parsed.data.paidAt).toISOString() : new Date().toISOString(),
  });
  if (error) return { error: error.message };

  revalidatePath("/studio/billing");
  revalidatePath(`/studio/billing/${parsed.data.invoiceId}`);
  revalidatePath("/studio");
  return { message: "Payment recorded." };
}

const editSchema = z.object({
  invoiceId: z.string().uuid(),
  issueDate: dateString,
  dueDate: dateString,
  notes: z.string().max(2000).optional(),
  terms: z.string().max(2000).optional(),
});

export async function updateInvoiceAction(
  _prev: InvoiceFormState,
  formData: FormData,
): Promise<InvoiceFormState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase and sign in to edit invoices." };

  const parsed = editSchema.safeParse({
    invoiceId: formData.get("invoiceId") || "",
    issueDate: formData.get("issueDate") || "",
    dueDate: formData.get("dueDate") || "",
    notes: formData.get("notes") || undefined,
    terms: formData.get("terms") || undefined,
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const { error } = await supabase
    .from("invoices")
    .update({
      issue_date: parsed.data.issueDate,
      due_date: parsed.data.dueDate,
      notes: parsed.data.notes || null,
      terms: parsed.data.terms || null,
    })
    .eq("id", parsed.data.invoiceId)
    .eq("studio_id", context.studio.id);

  if (error) return { error: error.message };
  revalidatePath("/studio/billing");
  revalidatePath(`/studio/billing/${parsed.data.invoiceId}`);
  revalidatePath("/studio");
  return { message: "Invoice updated." };
}

const creditNoteSchema = z.object({
  invoiceId: z.string().uuid(),
  amount: z.coerce.number().positive("Enter an amount."),
  reason: z.string().max(500).optional(),
});

export async function createCreditNoteAction(
  _prev: InvoiceFormState,
  formData: FormData,
): Promise<InvoiceFormState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase and sign in to create credit notes." };
  const parsed = creditNoteSchema.safeParse({
    invoiceId: formData.get("invoiceId") || "",
    amount: formData.get("amount") || 0,
    reason: formData.get("reason") || undefined,
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }
  const { error } = await supabase.rpc("create_credit_note", {
    p_studio: context.studio.id,
    p_invoice: parsed.data.invoiceId,
    p_amount: parsed.data.amount,
    p_reason: parsed.data.reason || null,
  });
  if (error) return { error: error.message };
  revalidatePath("/studio/billing");
  revalidatePath(`/studio/billing/${parsed.data.invoiceId}`);
  revalidatePath("/studio");
  return { message: "Credit note created." };
}
