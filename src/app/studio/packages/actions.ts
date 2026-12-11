"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

const addonSchema = z.object({ name: z.string().min(1).max(120), price: z.coerce.number().min(0), description: z.string().max(300).optional() });
const schema = z.object({
  id: z.string().optional(),
  name: z.string().min(2).max(120),
  genre: z.string().min(2).max(40),
  description: z.string().max(2000).optional(),
  basePrice: z.coerce.number().min(0),
  durationHours: z.coerce.number().min(0).max(200),
  deliverables: z.string().max(1000).optional(),
  includesSecondShooter: z.string().optional(),
  travelIncluded: z.string().optional(),
  addonsJson: z.string().optional(),
  status: z.enum(["draft", "active", "archived"]).default("active"),
});

export interface PackageState { error?: string; message?: string; }

export async function savePackageAction(_prev: PackageState, formData: FormData): Promise<PackageState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase to manage packages. (Demo mode is read-only.)" };

  const parsed = schema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name") || "",
    genre: formData.get("genre") || "wedding",
    description: formData.get("description") || "",
    basePrice: formData.get("basePrice") || 0,
    durationHours: formData.get("durationHours") || 0,
    deliverables: formData.get("deliverables") || "",
    includesSecondShooter: formData.get("includesSecondShooter") || undefined,
    travelIncluded: formData.get("travelIncluded") || undefined,
    addonsJson: formData.get("addonsJson") || "[]",
    status: formData.get("status") || "active",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Invalid package." };
  const d = parsed.data;
  let addons: { name: string; price: number; description?: string }[] = [];
  try {
    const raw = JSON.parse(d.addonsJson || "[]");
    if (Array.isArray(raw)) addons = raw.map((a) => addonSchema.safeParse(a)).filter((r) => r.success).map((r: any) => r.data);
  } catch { addons = []; }
  const payload = {
    studio_id: context.studio.id,
    name: d.name,
    slug: slugify(d.name),
    genre: d.genre,
    description: d.description || null,
    base_price: d.basePrice,
    currency: context.studio.currency || "INR",
    duration_hours: d.durationHours,
    deliverables: (d.deliverables || "").split(",").map((s) => s.trim()).filter(Boolean),
    includes_second_shooter: d.includesSecondShooter === "on",
    travel_included: d.travelIncluded === "on",
    addons,
    status: d.status,
  };

  const query = d.id
    ? supabase.from("service_packages").update(payload).eq("id", d.id).eq("studio_id", context.studio.id)
    : supabase.from("service_packages").insert(payload);
  const { error } = await query;
  if (error) return { error: error.message };

  revalidatePath("/studio/packages");
  revalidatePath("/studio/website");
  revalidatePath(`/photographers/${context.studio.slug}`);
  return { message: d.id ? "Package updated." : "Package created." };
}

export async function deletePackageAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const id = String(formData.get("id") || "");
  if (!id) return;
  await supabase.from("service_packages").delete().eq("id", id).eq("studio_id", context.studio.id);
  revalidatePath("/studio/packages");
  revalidatePath("/studio/website");
}
