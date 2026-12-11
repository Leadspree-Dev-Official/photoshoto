"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";

const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["manager", "photographer", "editor", "assistant", "accountant"]).default("photographer"),
});

export interface TeamState { error?: string; message?: string; }

export async function inviteTeamMemberAction(_prev: TeamState, formData: FormData): Promise<TeamState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase to invite team members. (Demo mode is read-only.)" };

  const parsed = inviteSchema.safeParse({
    email: formData.get("email") || "",
    role: formData.get("role") || "photographer",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Invalid invite." };

  const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { error } = await supabase.from("team_invitations").insert({
    studio_id: context.studio.id,
    email: parsed.data.email.toLowerCase(),
    role: parsed.data.role,
    token,
    expires_at: expiresAt,
    invited_by: context.user.id,
  });
  if (error) return { error: error.message };

  revalidatePath("/studio/team");
  return { message: `Invite created for ${parsed.data.email}. Email sending will be enabled when backend mail is configured.` };
}

const memberSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["manager", "photographer", "editor", "assistant", "accountant"]),
});

export async function updateMemberRoleAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const parsed = memberSchema.safeParse({
    userId: formData.get("userId") || "",
    role: formData.get("role") || "photographer",
  });
  if (!parsed.success) return;
  await supabase
    .from("photographer_members")
    .update({ role: parsed.data.role })
    .eq("studio_id", context.studio.id)
    .eq("user_id", parsed.data.userId);
  revalidatePath("/studio/team");
}

export async function removeMemberAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const userId = String(formData.get("userId") || "");
  if (!userId) return;
  await supabase
    .from("photographer_members")
    .delete()
    .eq("studio_id", context.studio.id)
    .eq("user_id", userId)
    .neq("role", "owner");
  revalidatePath("/studio/team");
}

export async function cancelInviteAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const id = String(formData.get("id") || "");
  if (!id) return;
  await supabase.from("team_invitations").delete().eq("studio_id", context.studio.id).eq("id", id);
  revalidatePath("/studio/team");
}
