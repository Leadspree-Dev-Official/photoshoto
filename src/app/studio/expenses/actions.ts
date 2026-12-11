"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";

const schema = z.object({
  category: z.string().min(1).max(80),
  vendor: z.string().max(120).optional(),
  description: z.string().max(400).optional(),
  amount: z.coerce.number().min(0).max(100_000_000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  billable: z.coerce.boolean().optional(),
  projectId: z.string().uuid().optional().or(z.literal("")),
});

export interface ExpenseState { error?: string; message?: string; }

export async function createExpenseAction(_prev: ExpenseState, formData: FormData): Promise<ExpenseState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase to save expenses. (Demo mode is read-only.)" };
  const parsed = schema.safeParse({
    category: formData.get("category") || "",
    vendor: formData.get("vendor") || "",
    description: formData.get("description") || "",
    amount: formData.get("amount") || 0,
    date: formData.get("date") || "",
    billable: formData.get("billable") === "on",
    projectId: formData.get("projectId") || "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Invalid expense." };
  const d = parsed.data;
  const { error } = await supabase.from("expenses").insert({
    studio_id: context.studio.id,
    project_id: d.projectId || null,
    category: d.category,
    vendor: d.vendor || null,
    description: d.description || null,
    amount: d.amount,
    date: d.date,
    billable: Boolean(d.billable),
    currency: "INR",
  });
  if (error) return { error: error.message };
  revalidatePath("/studio/expenses");
  revalidatePath("/studio/reports");
  return { message: "Expense added." };
}

export async function deleteExpenseAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const id = String(formData.get("id") || "");
  if (!id) return;
  await supabase.from("expenses").delete().eq("id", id).eq("studio_id", context.studio.id);
  revalidatePath("/studio/expenses");
  revalidatePath("/studio/reports");
}
