"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  const supabase = await getSupabaseServer();
  if (!user || !supabase) return;
  const id = String(formData.get("id") || "");
  if (!id) return;
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  revalidatePath("/studio/notifications");
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const user = await getCurrentUser();
  const supabase = await getSupabaseServer();
  if (!user || !supabase) return;
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  revalidatePath("/studio/notifications");
}
