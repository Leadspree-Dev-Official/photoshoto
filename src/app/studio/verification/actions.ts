"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";

const schema = z.object({
  documentUrl: z.string().url().optional().or(z.literal("")),
  gstin: z.string().max(20).optional(),
  note: z.string().max(1000).optional(),
});

export interface VerificationState { error?: string; message?: string; }

export async function submitVerificationAction(_prev: VerificationState, formData: FormData): Promise<VerificationState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase to submit verification. (Demo mode is read-only.)" };

  const parsed = schema.safeParse({
    documentUrl: formData.get("documentUrl") || "",
    gstin: formData.get("gstin") || "",
    note: formData.get("note") || "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Invalid verification details." };

  const documents = [
    parsed.data.documentUrl ? { url: parsed.data.documentUrl } : null,
    parsed.data.gstin ? { type: "gstin", value: parsed.data.gstin } : null,
    parsed.data.note ? { type: "note", value: parsed.data.note } : null,
  ].filter(Boolean);

  const { error } = await supabase.rpc("submit_studio_verification", {
    p_studio: context.studio.id,
    p_documents: documents,
  });
  if (error) return { error: error.message };

  revalidatePath("/studio/verification");
  revalidatePath("/studio");
  revalidatePath("/studio/settings");
  return { message: "Verification submitted. Our team reviews within 2 working days." };
}
