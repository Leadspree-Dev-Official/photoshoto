import { resolveStudio } from "@/lib/studio-context";
import { CURRENT_STUDIO } from "@/lib/demo";
import { getSupabaseServer } from "@/lib/supabase/server";
import { buildDefaultConfig } from "@/lib/website/config";
import { StudioPageHeader } from "@/components/studio/page-header";
import { WebsiteBuilder } from "@/components/studio/website-builder";
import type {
  Package,
  PortfolioImage,
  Review,
  WebsiteConfig,
} from "@/lib/types";

interface PackageRow {
  id: string;
  name: string;
  slug: string;
  genre: string;
  description: string | null;
  base_price: number;
  currency: string;
  duration_hours: number;
  deliverables: string[];
  includes_second_shooter: boolean;
  travel_included: boolean;
}

interface AssetRow {
  id: string;
  url: string;
  thumb_url: string | null;
  alt_text: string | null;
  caption: string | null;
  collection_id: string | null;
}

interface ReviewRow {
  id: string;
  client_name: string;
  rating: number;
  title: string | null;
  body: string | null;
  event: string | null;
  created_at: string;
  verified: boolean;
}

interface ConfigRow {
  template_id: string;
  draft_config: Record<string, unknown> | null;
  config: Record<string, unknown> | null;
  status: string;
}

export default async function WebsiteBuilderPage() {
  const { studio, demoMode } = await resolveStudio();
  const supabase = await getSupabaseServer();

  let packages: Package[] = [];
  let portfolio: PortfolioImage[] = [];
  let reviews: Review[] = [];
  let initialConfig: WebsiteConfig | null = null;
  let savedDomain: string | undefined;

  if (!demoMode && supabase) {
    const [packagesResult, assetsResult, reviewsResult, configResult] =
      await Promise.all([
        supabase
          .from("service_packages")
          .select("*")
          .eq("studio_id", studio.id)
          .eq("status", "active")
          .returns<PackageRow[]>(),
        supabase
          .from("portfolio_assets")
          .select("*")
          .eq("studio_id", studio.id)
          .eq("is_public", true)
          .returns<AssetRow[]>(),
        supabase
          .from("reviews")
          .select("*")
          .eq("studio_id", studio.id)
          .eq("status", "approved")
          .returns<ReviewRow[]>(),
        supabase
          .from("website_configs")
          .select("template_id, draft_config, config, status")
          .eq("studio_id", studio.id)
          .returns<ConfigRow[]>(),
      ]);

    packages = (packagesResult.data ?? []).map((row) => ({
      id: row.id,
      studioId: studio.id,
      name: row.name,
      genre: row.genre as Package["genre"],
      description: row.description ?? "",
      price: Number(row.base_price),
      currency: row.currency,
      durationHours: Number(row.duration_hours),
      deliverables: Array.isArray(row.deliverables) ? row.deliverables : [],
      includesSecondShooter: row.includes_second_shooter,
      travelIncluded: row.travel_included,
    }));

    portfolio = (assetsResult.data ?? []).map((row) => ({
      id: row.id,
      url: row.url,
      thumbUrl: row.thumb_url ?? undefined,
      alt: row.alt_text ?? "Portfolio image",
      caption: row.caption ?? undefined,
      collection: row.collection_id ?? undefined,
    }));

    reviews = (reviewsResult.data ?? []).map((row) => ({
      id: row.id,
      studioId: studio.id,
      clientName: row.client_name,
      rating: Number(row.rating),
      title: row.title ?? "",
      body: row.body ?? "",
      event: row.event ?? "",
      date: row.created_at,
      verified: row.verified,
    }));

    const saved = configResult.data?.[0];
    if (saved) {
      const candidate = (saved.draft_config ??
        saved.config) as unknown as WebsiteConfig | null;
      if (candidate && candidate.sections?.length) {
        initialConfig = candidate;
      }
      savedDomain = undefined;
    }
  }

  if (demoMode) {
    packages = CURRENT_STUDIO.packages;
    portfolio = CURRENT_STUDIO.portfolio;
    reviews = CURRENT_STUDIO.reviews;
    savedDomain = CURRENT_STUDIO.slug + ".photoshoto.com";
  }

  if (!initialConfig) {
    initialConfig = buildDefaultConfig(
      {
        slug: studio.slug,
        name: studio.name,
        tagline: studio.tagline || `${studio.name} photography`,
        bio: studio.bio || `${studio.name} is a photography studio in ${studio.city}.`,
        city: studio.city || "India",
        email: studio.email || "hello@example.com",
        phone: studio.phone || "",
        portfolio,
      },
      demoMode ? CURRENT_STUDIO.websiteTemplateId || "editorial-wedding" : "editorial-wedding",
    );
  }

  return (
    <div>
      <StudioPageHeader
        eyebrow="Website builder"
        title="Your website"
        description="Choose a template, tell your story and publish to your subdomain — or connect a custom domain."
        badge={{
          label: savedDomain ? savedDomain.replace(".photoshoto.com", "") : studio.slug,
          tone: "gold",
        }}
      />
      <div className="border-t border-line">
        <WebsiteBuilder
          studioId={studio.id}
          studioSlug={studio.slug}
          initialConfig={initialConfig}
          packages={packages}
          portfolio={portfolio}
          reviews={reviews}
          demoMode={demoMode}
        />
      </div>
    </div>
  );
}
