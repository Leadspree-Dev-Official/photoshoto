"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSupabaseServer } from "@/lib/supabase/server";

const configSchema = z.object({
  enabled: z.boolean().default(true),
  subdomain: z.string().min(1),
  customDomain: z.string().optional(),
  templateId: z.string().min(1),
  theme: z.object({
    paper: z.string(),
    ink: z.string(),
    accent: z.string(),
    font: z.enum(["editorial", "modern", "minimal", "bold"]),
  }),
  brand: z.object({
    name: z.string().min(1),
    logoUrl: z.string().optional(),
    tagline: z.string(),
    description: z.string(),
  }),
  hero: z.object({
    imageUrl: z.string(),
    eyebrow: z.string(),
    headline: z.string(),
    subheadline: z.string(),
    layout: z.enum(["full", "split", "centered"]),
    overlay: z.number().min(0).max(1),
  }),
  sections: z.array(
    z.object({
      id: z.string(),
      type: z.string(),
      title: z.string(),
      enabled: z.boolean(),
      order: z.number(),
      content: z.record(z.string(), z.string()).optional(),
    }),
  ),
  seo: z.object({
    title: z.string(),
    description: z.string(),
    ogImage: z.string().optional(),
  }),
  contact: z.object({
    email: z.string(),
    phone: z.string(),
    whatsapp: z.string().optional(),
    city: z.string(),
  }),
  socials: z.record(z.string(), z.string()).default({}),
});

export interface SaveWebsiteState {
  error?: string;
  message?: string;
  version?: number;
}

export async function saveWebsiteAction(
  _prevState: SaveWebsiteState,
  formData: FormData,
): Promise<SaveWebsiteState> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return {
      error:
        "Connect Supabase to save and publish. In demo mode the builder previews changes but nothing is stored.",
    };
  }

  const studioId = String(formData.get("studioId") || "");
  const slug = String(formData.get("slug") || "");
  const publish = String(formData.get("publish") || "") === "true";
  const rawConfig = String(formData.get("config") || "");

  if (!studioId) return { error: "Missing studio." };

  let parsedConfig: z.infer<typeof configSchema>;
  try {
    parsedConfig = configSchema.parse(JSON.parse(rawConfig));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { error: `Invalid site config: ${error.issues[0]?.message}` };
    }
    return { error: "The site config could not be read." };
  }

  const { error: upsertError } = await supabase.from("website_configs").upsert({
    studio_id: studioId,
    template_id: parsedConfig.templateId,
    draft_config: parsedConfig,
  });

  if (upsertError) {
    return { error: upsertError.message };
  }

  if (!publish) {
    revalidatePath(`/site/${slug}`);
    return { message: "Draft saved. Publish when you're ready." };
  }

  const { data: version, error: publishError } = await supabase.rpc(
    "publish_website",
    { p_studio: studioId, p_snapshot: parsedConfig },
  );

  if (publishError) {
    return { error: publishError.message };
  }

  revalidatePath(`/site/${slug}`);
  revalidatePath("/studio/website");

  return {
    message: `Published — version ${version} is live at ${slug}.photoshoto.com`,
    version: Number(version ?? 0),
  };
}
