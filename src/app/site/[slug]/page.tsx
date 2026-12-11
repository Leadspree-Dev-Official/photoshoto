import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStudioProfile } from "@/lib/marketplace";
import { loadWebsiteConfig } from "@/lib/website/load";
import { SiteRenderer } from "@/components/website/site-renderer";
import { absoluteUrl } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { config } = await loadWebsiteConfig(slug, null);

  if (config?.seo?.title) {
    return {
      title: config.seo.title,
      description: config.seo.description,
      alternates: { canonical: absoluteUrl(`/site/${slug}`) },
    };
  }

  return { title: "Photographer website" };
}

export default async function PublicSitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await getStudioProfile(slug);
  if (!profile) notFound();

  const { config } = await loadWebsiteConfig(slug, {
    slug: profile.studio.slug,
    name: profile.studio.name,
    tagline: String(profile.studio.tagline ?? `${profile.studio.name} photography`),
    bio: String(
      profile.studio.bio ??
        `${profile.studio.name} is a photography studio in ${profile.studio.city}.`,
    ),
    city: profile.studio.city,
    email: String(profile.studio.email ?? `hello@${slug}.com`),
    phone: String(profile.studio.phone ?? ""),
    portfolio: profile.portfolio,
  });

  if (!config) notFound();

  return (
    <SiteRenderer
      config={config}
      packages={profile.packages}
      portfolio={profile.portfolio}
      reviews={profile.reviews}
      studioSlug={slug}
    />
  );
}
