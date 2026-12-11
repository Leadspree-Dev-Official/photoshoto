"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { findOrCreateClient } from "@/lib/clients";

async function requireSupabase() {
  const supabase = await getSupabaseServer();
  const user = await getCurrentUser();
  if (!supabase || !user) return null;
  return { supabase, user };
}

export async function updateInquiryStatusAction(formData: FormData) {
  const context = await requireSupabase();
  if (!context) return;

  const inquiryId = String(formData.get("inquiryId") || "");
  const status = String(formData.get("status") || "");
  const studioId = String(formData.get("studioId") || "");
  if (!inquiryId || !status) return;

  const { error } = await context.supabase
    .from("inquiries")
    .update({
      status,
      responded_at: status === "new" ? null : new Date().toISOString(),
    })
    .eq("id", inquiryId)
    .eq("studio_id", studioId);

  if (!error) {
    revalidatePath("/studio/inquiries");
    revalidatePath(`/studio/inquiries/${inquiryId}`);
    revalidatePath("/studio");
  }
}

export async function convertInquiryAction(formData: FormData) {
  const context = await requireSupabase();
  if (!context) return;

  const inquiryId = String(formData.get("inquiryId") || "");
  if (!inquiryId) return;

  const { data: inquiry } = await context.supabase
    .from("inquiries")
    .select("*")
    .eq("id", inquiryId)
    .single();

  if (!inquiry) return;

  const { data: studio } = await context.supabase
    .from("photographer_studios")
    .select("id, currency")
    .eq("id", inquiry.studio_id)
    .single();

  if (!studio) return;

  const clientId = await findOrCreateClient(context.supabase, studio.id, {
    name: inquiry.name,
    email: inquiry.email,
    phone: inquiry.phone,
    city: inquiry.event_city,
    source: "inquiry",
  });

  const { data: project } = await context.supabase
    .from("projects")
    .insert({
      studio_id: studio.id,
      client_id: clientId,
      inquiry_id: inquiry.id,
      title: `${inquiry.name} — ${inquiry.event_city ?? "Shoot"}`,
      genre: inquiry.genre,
      event_date: inquiry.event_date,
      venue: inquiry.venue,
      city: inquiry.event_city,
      status: "consultation",
      currency: studio.currency,
      total_value: inquiry.budget_min ?? 0,
      next_action: "Schedule a consultation call",
    })
    .select("id")
    .single();

  await context.supabase
    .from("inquiries")
    .update({ status: "consult_scheduled", client_id: clientId })
    .eq("id", inquiryId);

  revalidatePath("/studio/inquiries");
  revalidatePath("/studio/projects");
  revalidatePath("/studio");

  if (project?.id) {
    redirect(`/studio/projects/${project.id}`);
  }
}
