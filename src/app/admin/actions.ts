"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseServer } from "@/lib/supabase/server";
import { isPlatformAdmin } from "@/lib/auth";

async function guard() {
  const ok = await isPlatformAdmin();
  const supabase = await getSupabaseServer();
  if (!ok || !supabase) return null;
  return supabase;
}

export async function updateStudioAdminAction(formData: FormData): Promise<void> {
  const supabase = await guard();
  if (!supabase) return;
  const id = String(formData.get("id") || "");
  if (!id) return;
  const patch: Record<string, unknown> = {};
  const status = String(formData.get("status") || "");
  const verification = String(formData.get("verification") || "");
  const plan = String(formData.get("plan_code") || "");
  const featuredUntil = String(formData.get("featured_until") || "");
  if (status) patch.status = status;
  if (verification) {
    patch.verification = verification;
    if (verification === "verified") patch.verified_at = new Date().toISOString();
  }
  if (plan) patch.plan_code = plan;
  if (featuredUntil) patch.featured_until = new Date(featuredUntil).toISOString();
  else if (formData.get("clear_featured") === "1") patch.featured_until = null;
  if (!Object.keys(patch).length) return;
  await supabase.from("photographer_studios").update(patch).eq("id", id);
  revalidatePath("/admin");
  revalidatePath("/admin/studios");
}

export async function moderateReviewAdminAction(formData: FormData): Promise<void> {
  const supabase = await guard();
  if (!supabase) return;
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !["approved", "rejected", "pending"].includes(status)) return;
  await supabase.from("reviews").update({ status }).eq("id", id);
  revalidatePath("/admin");
  revalidatePath("/admin/reviews");
}
