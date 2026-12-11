"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";

const schema = z.object({
  projectId: z.string().uuid().optional().or(z.literal("")),
  title: z.string().min(2).max(200),
  clientName: z.string().min(2).max(120),
  clientEmail: z.string().email().optional().or(z.literal("")),
  summary: z.string().max(4000).optional(),
  amount: z.coerce.number().min(0),
  validUntil: z.string().optional(),
  terms: z.string().max(4000).optional(),
});

export interface DocState { error?: string; message?: string; }

export async function createProposalAction(_prev: DocState, formData: FormData): Promise<DocState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase and sign in to create proposals." };

  const parsed = schema.safeParse({
    projectId: formData.get("projectId") || "",
    title: formData.get("title") || "",
    clientName: formData.get("clientName") || "",
    clientEmail: formData.get("clientEmail") || "",
    summary: formData.get("summary") || "",
    amount: formData.get("amount") || 0,
    validUntil: formData.get("validUntil") || "",
    terms: formData.get("terms") || "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Invalid proposal." };
  const d = parsed.data;
  const total = d.amount;

  const { data, error } = await supabase.from("proposals").insert({
    studio_id: context.studio.id,
    project_id: d.projectId || null,
    title: d.title,
    client_name: d.clientName,
    client_email: d.clientEmail || null,
    issue_date: new Date().toISOString().slice(0, 10),
    valid_until: d.validUntil || null,
    summary: d.summary || null,
    sections: [],
    items: [{ id: "line-1", description: d.title, quantity: 1, unitPrice: total, taxRate: 0, hsnSac: "998381" }],
    currency: context.studio.currency || "INR",
    subtotal: total,
    tax_amount: 0,
    total_amount: total,
    status: "draft",
    terms: d.terms || null,
  }).select("id").single();

  if (error || !data) return { error: error?.message || "Could not create proposal." };
  revalidatePath("/studio/proposals");
  revalidatePath("/studio");
  redirect(`/studio/proposals/${data.id}`);
}

export async function sendProposalAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const id = String(formData.get("proposalId") || "");
  if (!id) return;
  await supabase.rpc("mark_proposal_sent", { p_studio: context.studio.id, p_proposal: id });
  revalidatePath("/studio/proposals");
  revalidatePath(`/studio/proposals/${id}`);
}
