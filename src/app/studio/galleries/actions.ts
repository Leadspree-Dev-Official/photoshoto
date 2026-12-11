"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

const gallerySchema = z.object({
  title: z.string().min(2).max(160),
  clientName: z.string().max(120).optional(),
  projectId: z.string().uuid().optional().or(z.literal("")),
  expiresAt: z.string().optional(),
  password: z.string().max(80).optional(),
});

export interface GalleryState { error?: string; message?: string; }

export async function createGalleryAction(_prev: GalleryState, formData: FormData): Promise<GalleryState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase to manage galleries. (Demo mode is read-only.)" };

  const parsed = gallerySchema.safeParse({
    title: formData.get("title") || "",
    clientName: formData.get("clientName") || "",
    projectId: formData.get("projectId") || "",
    expiresAt: formData.get("expiresAt") || "",
    password: formData.get("password") || "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Invalid gallery." };
  const d = parsed.data;

  const { data, error } = await supabase.from("client_galleries").insert({
    studio_id: context.studio.id,
    project_id: d.projectId || null,
    title: d.title,
    slug: slugify(d.title),
    client_name: d.clientName || null,
    expires_at: d.expiresAt ? new Date(d.expiresAt).toISOString() : null,
    status: "draft",
  }).select("id").single();

  if (error || !data) return { error: error?.message || "Could not create gallery." };
  revalidatePath("/studio/galleries");
  redirect(`/studio/galleries/${data.id}`);
}

export async function updateGalleryAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const id = String(formData.get("id") || "");
  if (!id) return;
  const status = String(formData.get("status") || "draft");
  const expiresAt = String(formData.get("expiresAt") || "");
  await supabase.from("client_galleries").update({
    status,
    expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
    download_enabled: formData.get("downloadEnabled") === "on",
    watermark_enabled: formData.get("watermarkEnabled") === "on",
    delivered_at: status === "delivered" ? new Date().toISOString() : null,
  }).eq("id", id).eq("studio_id", context.studio.id);
  revalidatePath("/studio/galleries");
  revalidatePath(`/studio/galleries/${id}`);
}

export async function deleteGalleryAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const id = String(formData.get("id") || "");
  if (!id) return;
  await supabase.from("client_galleries").delete().eq("id", id).eq("studio_id", context.studio.id);
  revalidatePath("/studio/galleries");
}

export async function addGalleryAssetAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const galleryId = String(formData.get("galleryId") || "");
  const url = String(formData.get("url") || "");
  if (!galleryId || !url) return;
  await supabase.from("gallery_assets").insert({
    studio_id: context.studio.id,
    gallery_id: galleryId,
    url,
    thumb_url: url,
    filename: url.split("/").pop() || null,
  });
  revalidatePath(`/studio/galleries/${galleryId}`);
}

export async function deleteGalleryAssetAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const galleryId = String(formData.get("galleryId") || "");
  const id = String(formData.get("id") || "");
  if (!id) return;
  await supabase.from("gallery_assets").delete().eq("id", id).eq("studio_id", context.studio.id);
  revalidatePath(`/studio/galleries/${galleryId}`);
}

export async function ensureGalleryShareAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const galleryId = String(formData.get("galleryId") || "");
  if (!galleryId) return;
  await supabase.rpc("ensure_gallery_share_token", {
    p_studio: context.studio.id,
    p_gallery: galleryId,
  });
  revalidatePath(`/studio/galleries/${galleryId}`);
}

export async function setGalleryPasswordAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const galleryId = String(formData.get("galleryId") || "");
  if (!galleryId) return;
  const password = String(formData.get("password") || "");
  await supabase.rpc("set_gallery_password", {
    p_studio: context.studio.id,
    p_gallery: galleryId,
    p_password: password,
  });
  revalidatePath(`/studio/galleries/${galleryId}`);
}
