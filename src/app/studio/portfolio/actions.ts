"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";

const schema = z.object({
  url: z.string().url("Enter a valid image URL."),
  altText: z.string().max(200).optional(),
  caption: z.string().max(300).optional(),
  collection: z.string().max(120).optional(),
});

export interface PortfolioState { error?: string; message?: string; }

export async function addPortfolioAssetAction(_prev: PortfolioState, formData: FormData): Promise<PortfolioState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return { error: "Connect Supabase to manage portfolio. (Demo mode is read-only.)" };
  const parsed = schema.safeParse({
    url: formData.get("url") || "",
    altText: formData.get("altText") || "",
    caption: formData.get("caption") || "",
    collection: formData.get("collection") || "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Invalid image." };
  const d = parsed.data;
  const { error } = await supabase.from("portfolio_assets").insert({
    studio_id: context.studio.id,
    url: d.url,
    thumb_url: d.url,
    alt_text: d.altText || "Portfolio image",
    caption: d.caption || null,
    is_public: true,
  });
  if (error) return { error: error.message };
  revalidatePath("/studio/portfolio");
  revalidatePath("/studio/website");
  revalidatePath(`/photographers/${context.studio.slug}`);
  return { message: "Image added." };
}

export async function deletePortfolioAssetAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const id = String(formData.get("id") || "");
  if (!id) return;
  await supabase.from("portfolio_assets").delete().eq("id", id).eq("studio_id", context.studio.id);
  revalidatePath("/studio/portfolio");
  revalidatePath("/studio/website");
}
