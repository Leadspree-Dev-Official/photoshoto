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
  body: z.string().min(10).max(20000),
});

export interface DocState { error?: string; message?: string; }

export async function createContractAction(_prev: DocState, formData: FormData): Promise<DocState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase and sign in to create contracts." };

  const parsed = schema.safeParse({
    projectId: formData.get("projectId") || "",
    title: formData.get("title") || "",
    clientName: formData.get("clientName") || "",
    clientEmail: formData.get("clientEmail") || "",
    body: formData.get("body") || "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Invalid contract." };
  const d = parsed.data;

  const { data, error } = await supabase.from("contracts").insert({
    studio_id: context.studio.id,
    project_id: d.projectId || null,
    title: d.title,
    client_name: d.clientName,
    client_email: d.clientEmail || null,
    body: d.body,
    status: "draft",
  }).select("id").single();

  if (error || !data) return { error: error?.message || "Could not create contract." };
  revalidatePath("/studio/contracts");
  revalidatePath("/studio");
  redirect(`/studio/contracts/${data.id}`);
}

export async function sendContractAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const id = String(formData.get("contractId") || "");
  if (!id) return;
  await supabase.rpc("mark_contract_sent", { p_studio: context.studio.id, p_contract: id });
  revalidatePath("/studio/contracts");
  revalidatePath(`/studio/contracts/${id}`);
}
