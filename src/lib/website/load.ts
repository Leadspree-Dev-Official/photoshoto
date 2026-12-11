import { getSupabaseAdmin, getSupabaseServer } from "@/lib/supabase/server";
import { buildDefaultConfig } from "./config";
import { CURRENT_STUDIO } from "@/lib/demo";
import type { WebsiteConfig } from "@/lib/types";

interface ConfigRow {
  studio_id: string;
  template_id: string;
  config: Record<string, unknown>;
  draft_config: Record<string, unknown>;
  status: string;
}

/**
 * Loads the published website config for a studio. Falls back to a generated
 * config from the studio profile (demo catalog or live RPC data) when nothing
 * has been saved yet.
 */
export async function loadWebsiteConfig(
  slug: string,
  fallback: Omit<
    Parameters<typeof buildDefaultConfig>[0],
    never
  > | null,
): Promise<{ config: WebsiteConfig | null; source: "saved" | "generated" | "none" }> {
  const admin = getSupabaseAdmin();

  if (admin) {
    const { data: studio } = await admin
      .from("photographer_studios")
      .select("id")
      .eq("slug", slug)
      .eq("status", "active")
      .single();

    if (studio) {
      const { data: rows } = await admin
        .from("website_configs")
        .select("studio_id, template_id, config, draft_config, status")
        .eq("studio_id", studio.id)
        .returns<ConfigRow[]>();

      const row = rows?.[0];
      if (row) {
        const config = row.config as unknown as WebsiteConfig;
        return { config, source: "saved" };
      }

      if (fallback) {
        return {
          config: buildDefaultConfig(
            { ...fallback },
            (await getSupabaseServer()) ? "editorial-wedding" : "editorial-wedding",
          ),
          source: "generated",
        };
      }
      return { config: null, source: "none" };
    }
  }

  // No Supabase (or studio not found): fall back to the demo catalog so the
  // product is explorable without a database.
  const demo = CURRENT_STUDIO.slug === slug ? CURRENT_STUDIO : null;
  if (demo) {
    return {
      config: buildDefaultConfig(
        {
          slug: demo.slug,
          name: demo.name,
          tagline: demo.tagline,
          bio: demo.bio,
          city: demo.city,
          email: demo.email,
          phone: demo.phone,
          whatsapp: demo.whatsapp,
          portfolio: demo.portfolio,
        },
        demo.websiteTemplateId || "editorial-wedding",
      ),
      source: "generated",
    };
  }

  if (fallback) {
    return { config: buildDefaultConfig({ ...fallback }, "editorial-wedding"), source: "generated" };
  }

  return { config: null, source: "none" };
}
