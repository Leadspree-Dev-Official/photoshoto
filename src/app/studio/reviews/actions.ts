"use server";

import { revalidatePath } from "next/cache";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";

export async function moderateReviewAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !["approved", "rejected", "pending"].includes(status)) return;
  await supabase
    .from("reviews")
    .update({ status })
    .eq("id", id)
    .eq("studio_id", context.studio.id);
  revalidatePath("/studio/reviews");
  revalidatePath("/studio");
  revalidatePath(`/photographers/${context.studio.slug}`);
}
