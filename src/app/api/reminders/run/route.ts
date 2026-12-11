import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Reminder sweep (W1-8). Call from a cron (Vercel Cron / external) with:
 *   Authorization: Bearer $CRON_SECRET
 * It marks overdue invoices/milestones and returns a summary payload that can be
 * used by an email/WhatsApp worker. Without CRON_SECRET configured it refuses.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const today = new Date().toISOString().slice(0, 10);

  // Mark overdue invoices (sent/partially_paid past due).
  const { data: overdueInvoices } = await admin
    .from("invoices")
    .select("id, studio_id, number, client_id, balance_due, due_date, currency, status")
    .lt("due_date", today)
    .in("status", ["sent", "partially_paid"])
    .limit(200);

  const overdueIds = (overdueInvoices ?? []).map((i: any) => i.id);
  if (overdueIds.length) {
    // Use service role update; status is protected by trigger for normal users but service role is allowed.
    await admin.from("invoices").update({ status: "overdue" }).in("id", overdueIds);
  }

  // Milestones due soon / overdue (for reminders)
  const in7 = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const { data: dueMilestones } = await admin
    .from("invoice_milestones")
    .select("id, studio_id, invoice_id, name, amount, due_date, status")
    .eq("status", "pending")
    .lte("due_date", in7)
    .order("due_date", { ascending: true })
    .limit(200);

  return NextResponse.json({
    ok: true,
    today,
    overdueInvoicesMarked: overdueIds.length,
    dueMilestones: (dueMilestones ?? []).length,
    // The caller/worker can use these to send emails/WhatsApp.
    overdueInvoices: overdueInvoices ?? [],
    milestones: dueMilestones ?? [],
  });
}
