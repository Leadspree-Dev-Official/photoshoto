"use server";

import { revalidatePath } from "next/cache";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";
import type { NotificationPrefs } from "./prefs";

export async function saveNotificationPrefsAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const prefs: NotificationPrefs = {
    inquiryEmail: formData.get("inquiryEmail") === "on",
    paymentEmail: formData.get("paymentEmail") === "on",
    reviewEmail: formData.get("reviewEmail") === "on",
    deliveryEmail: formData.get("deliveryEmail") === "on",
    reminderEmail: formData.get("reminderEmail") === "on",
    whatsapp: formData.get("whatsapp") === "on",
  };
  // Store in studio.settings.notification_prefs (jsonb) — backend-ready, no new table.
  const { data } = await supabase
    .from("photographer_studios")
    .select("settings")
    .eq("id", context.studio.id)
    .maybeSingle<any>();
  const existing = (data?.settings && typeof data.settings === "object") ? data.settings : {};
  await supabase
    .from("photographer_studios")
    .update({ settings: { ...existing, notification_prefs: prefs } })
    .eq("id", context.studio.id);
  revalidatePath("/studio/settings/notifications");
}
