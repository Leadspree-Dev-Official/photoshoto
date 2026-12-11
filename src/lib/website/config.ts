import type { PortfolioImage, Studio, WebsiteConfig, WebsiteSection } from "@/lib/types";
import { getWebsiteTemplate } from "./templates";

const SECTION_TITLES: Record<string, string> = {
  hero: "Hero",
  intro: "Introduction",
  portfolio: "Portfolio",
  collections: "Collections",
  packages: "Packages & pricing",
  about: "About",
  process: "How I work",
  testimonials: "Kind words",
  faq: "Questions",
  inquiry: "Enquire",
  availability: "Availability",
  journal: "Journal",
  footer: "Footer",
};

export function buildSections(templateId: string): WebsiteSection[] {
  const template = getWebsiteTemplate(templateId);
  return template.sections.map((type, index) => ({
    id: `${type}-${index}`,
    type,
    title: SECTION_TITLES[type] ?? type,
    enabled: true,
    order: index,
  }));
}

export function buildDefaultConfig(
  studio: Pick<
    Studio,
    "slug" | "name" | "tagline" | "bio" | "city" | "email" | "phone" | "portfolio"
  > & { whatsapp?: string },
  templateId: string,
): WebsiteConfig {
  const template = getWebsiteTemplate(templateId);
  const hero = studio.portfolio[0];

  return {
    enabled: true,
    subdomain: studio.slug,
    templateId,
    theme: {
      paper: template.palette[0],
      ink: template.palette[1],
      accent: template.palette[2],
      font: template.font,
    },
    brand: {
      name: studio.name,
      tagline: studio.tagline,
      description: studio.bio,
    },
    hero: {
      imageUrl: hero?.url ?? studio.portfolio[0]?.thumbUrl ?? "",
      eyebrow: template.sample.eyebrow.includes(studio.city)
        ? template.sample.eyebrow
        : `${studio.city} · ${template.categoryLabel}`,
      headline: template.sample.headline,
      subheadline: template.sample.subheadline,
      layout: template.heroLayout,
      overlay: 0.45,
    },
    sections: buildSections(templateId),
    seo: {
      title: `${studio.name} — ${studio.city} photographer`,
      description: studio.tagline,
    },
    contact: {
      email: studio.email,
      phone: studio.phone,
      whatsapp: studio.whatsapp,
      city: studio.city,
    },
    socials: {},
  };
}

export function visibleSections(config: WebsiteConfig): WebsiteSection[] {
  return config.sections
    .filter((section) => section.enabled)
    .sort((a, b) => a.order - b.order);
}

export function firstPortfolioImage(images: PortfolioImage[]): string | undefined {
  return images[0]?.thumbUrl || images[0]?.url;
}
