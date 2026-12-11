"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";

const schema = z.object({
  name: z.string().min(2).max(120),
  tagline: z.string().max(200).optional(),
  bio: z.string().max(4000).optional(),
  ownerName: z.string().max(120).optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(40).optional(),
  publicEmail: z.string().email().optional().or(z.literal("")),
  publicPhone: z.string().max(40).optional(),
  city: z.string().max(120).optional(),
  state: z.string().max(120).optional(),
  genres: z.string().max(400).optional(),
  serviceAreas: z.string().max(400).optional(),
  languages: z.string().max(400).optional(),
  teamSize: z.coerce.number().int().min(1).max(200).optional(),
});

export interface SettingsState { error?: string; message?: string; }

function splitCsv(value?: string) {
  return (value || "").split(",").map((s) => s.trim()).filter(Boolean);
}

export async function updateStudioSettingsAction(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase and sign in to save settings. (Demo mode is read-only.)" };

  const parsed = schema.safeParse({
    name: formData.get("name") || "",
    tagline: formData.get("tagline") || "",
    bio: formData.get("bio") || "",
    ownerName: formData.get("ownerName") || "",
    email: formData.get("email") || "",
    phone: formData.get("phone") || "",
    publicEmail: formData.get("publicEmail") || "",
    publicPhone: formData.get("publicPhone") || "",
    city: formData.get("city") || "",
    state: formData.get("state") || "",
    genres: formData.get("genres") || "",
    serviceAreas: formData.get("serviceAreas") || "",
    languages: formData.get("languages") || "",
    teamSize: formData.get("teamSize") || 1,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Invalid settings." };
  const d = parsed.data;

  const { error } = await supabase.from("photographer_studios").update({
    name: d.name,
    tagline: d.tagline || null,
    bio: d.bio || null,
    owner_name: d.ownerName || null,
    email: d.email || null,
    phone: d.phone || null,
    public_email: d.publicEmail || null,
    public_phone: d.publicPhone || null,
    city: d.city || null,
    state: d.state || null,
    genres: splitCsv(d.genres),
    service_areas: splitCsv(d.serviceAreas),
    languages: splitCsv(d.languages),
    team_size: d.teamSize ?? 1,
  }).eq("id", context.studio.id);

  if (error) return { error: error.message };
  revalidatePath("/studio/settings");
  revalidatePath("/studio");
  revalidatePath(`/photographers/${context.studio.slug}`);
  return { message: "Settings saved." };
}
