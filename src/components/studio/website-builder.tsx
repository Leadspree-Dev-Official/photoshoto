"use client";

import { useActionState, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  Monitor,
  Smartphone,
  Sparkles,
} from "lucide-react";
import type {
  Package,
  PortfolioImage,
  Review,
  WebsiteConfig,
  WebsiteSection,
} from "@/lib/types";
import { WEBSITE_TEMPLATES, getWebsiteTemplate } from "@/lib/website/templates";
import { buildSections } from "@/lib/website/config";
import { SiteRenderer } from "@/components/website/site-renderer";
import { saveWebsiteAction, type SaveWebsiteState } from "@/app/studio/website/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/utils";

const PANELS = ["template", "content", "sections", "domain"] as const;
type Panel = (typeof PANELS)[number];

export function WebsiteBuilder({
  studioId,
  studioSlug,
  initialConfig,
  packages,
  portfolio,
  reviews,
  demoMode,
  savedDomain,
}: {
  studioId: string;
  studioSlug: string;
  initialConfig: WebsiteConfig;
  packages: Package[];
  portfolio: PortfolioImage[];
  reviews: Review[];
  demoMode: boolean;
  savedDomain?: string;
}) {
  const [config, setConfig] = useState<WebsiteConfig>(initialConfig);
  const [panel, setPanel] = useState<Panel>("template");
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [state, formAction, pending] = useActionState<SaveWebsiteState, FormData>(
    saveWebsiteAction,
    {},
  );

  const activeTemplate = getWebsiteTemplate(config.templateId);

  const update = <K extends keyof WebsiteConfig>(
    key: K,
    value: WebsiteConfig[K],
  ) => {
    setConfig((current) => ({ ...current, [key]: value }));
  };

  const applyTemplate = (templateId: string) => {
    const template = getWebsiteTemplate(templateId);
    setConfig((current) => ({
      ...current,
      templateId,
      theme: {
        paper: template.palette[0],
        ink: template.palette[1],
        accent: template.palette[2],
        font: template.font,
      },
      hero: {
        ...current.hero,
        eyebrow: template.sample.eyebrow,
        headline: template.sample.headline,
        subheadline: template.sample.subheadline,
        layout: template.heroLayout,
      },
      sections: buildSections(templateId),
    }));
  };

  const toggleSection = (id: string) => {
    setConfig((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === id ? { ...section, enabled: !section.enabled } : section,
      ),
    }));
  };

  const moveSection = (id: string, direction: -1 | 1) => {
    setConfig((current) => {
      const sorted = [...current.sections].sort((a, b) => a.order - b.order);
      const index = sorted.findIndex((section) => section.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= sorted.length) return current;
      const swapped = [...sorted];
      [swapped[index], swapped[target]] = [swapped[target], swapped[index]];
      return {
        ...current,
        sections: swapped.map((section, order) => ({ ...section, order })),
      };
    });
  };

  const enabledCount = useMemo(
    () => config.sections.filter((section) => section.enabled).length,
    [config.sections],
  );

  return (
    <form action={formAction} className="grid min-h-[calc(100vh-8rem)] lg:grid-cols-[340px_1fr]">
      <input type="hidden" name="studioId" value={studioId} />
      <input type="hidden" name="slug" value={studioSlug} />
      <input type="hidden" name="config" value={JSON.stringify(config)} />

      <aside className="border-r border-line bg-[#fffdf8]">
        <div className="border-b border-line p-4">
          <div className="flex flex-wrap gap-1.5">
            {PANELS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setPanel(item)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium capitalize transition",
                  panel === item
                    ? "bg-ink text-paper"
                    : "text-ink-soft hover:bg-paper-deep",
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[calc(100vh-12rem)] overflow-y-auto p-4">
          {panel === "template" ? (
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium">Choose a template</p>
                <p className="mt-1 text-xs text-muted">
                  Switching keeps your words and portfolio — only the design changes.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {WEBSITE_TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => applyTemplate(template.id)}
                    className={cn(
                      "overflow-hidden rounded-xl border text-left transition",
                      config.templateId === template.id
                        ? "border-clay ring-1 ring-clay"
                        : "border-line hover:border-clay/50",
                    )}
                  >
                    <div
                      className="h-20 w-full"
                      style={{
                        background: `linear-gradient(135deg, ${template.palette[0]} 0%, ${template.palette[0]} 45%, ${template.palette[2]} 45%, ${template.palette[2]} 55%, ${template.palette[1]} 55%)`,
                      }}
                    />
                    <div className="space-y-1 p-2.5">
                      <p className="text-xs font-medium leading-tight">{template.name}</p>
                      <p className="text-[0.6rem] uppercase tracking-[0.12em] text-muted">
                        {template.categoryLabel}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {panel === "content" ? (
            <div className="space-y-4">
              <p className="text-sm font-medium">Brand & hero</p>
              <Field label="Studio name">
                <Input
                  value={config.brand.name}
                  onChange={(event) =>
                    update("brand", { ...config.brand, name: event.target.value })
                  }
                />
              </Field>
              <Field label="Tagline">
                <Input
                  value={config.brand.tagline}
                  onChange={(event) =>
                    update("brand", { ...config.brand, tagline: event.target.value })
                  }
                />
              </Field>
              <Field label="About the studio">
                <Textarea
                  value={config.brand.description}
                  onChange={(event) =>
                    update("brand", {
                      ...config.brand,
                      description: event.target.value,
                    })
                  }
                />
              </Field>
              <div className="border-t border-line pt-4">
                <p className="mb-3 text-sm font-medium">Hero</p>
                <Field label="Eyebrow">
                  <Input
                    value={config.hero.eyebrow}
                    onChange={(event) =>
                      update("hero", { ...config.hero, eyebrow: event.target.value })
                    }
                  />
                </Field>
                <Field label="Headline" className="mt-3">
                  <Textarea
                    value={config.hero.headline}
                    onChange={(event) =>
                      update("hero", { ...config.hero, headline: event.target.value })
                    }
                  />
                </Field>
                <Field label="Subheadline" className="mt-3">
                  <Textarea
                    value={config.hero.subheadline}
                    onChange={(event) =>
                      update("hero", {
                        ...config.hero,
                        subheadline: event.target.value,
                      })
                    }
                  />
                </Field>
                <Field label="Hero layout" className="mt-3">
                  <Select
                    value={config.hero.layout}
                    onChange={(event) =>
                      update("hero", {
                        ...config.hero,
                        layout: event.target.value as WebsiteConfig["hero"]["layout"],
                      })
                    }
                  >
                    <option value="full">Full bleed image</option>
                    <option value="split">Split image + text</option>
                    <option value="centered">Centered editorial</option>
                  </Select>
                </Field>
              </div>
              <div className="border-t border-line pt-4">
                <p className="mb-3 text-sm font-medium">Contact</p>
                <Field label="Email">
                  <Input
                    value={config.contact.email}
                    onChange={(event) =>
                      update("contact", { ...config.contact, email: event.target.value })
                    }
                  />
                </Field>
                <Field label="Phone" className="mt-3">
                  <Input
                    value={config.contact.phone}
                    onChange={(event) =>
                      update("contact", { ...config.contact, phone: event.target.value })
                    }
                  />
                </Field>
                <Field label="City" className="mt-3">
                  <Input
                    value={config.contact.city}
                    onChange={(event) =>
                      update("contact", { ...config.contact, city: event.target.value })
                    }
                  />
                </Field>
              </div>
              <div className="border-t border-line pt-4">
                <p className="mb-3 text-sm font-medium">SEO</p>
                <Field label="Page title">
                  <Input
                    value={config.seo.title}
                    onChange={(event) =>
                      update("seo", { ...config.seo, title: event.target.value })
                    }
                  />
                </Field>
                <Field label="Meta description" className="mt-3">
                  <Textarea
                    value={config.seo.description}
                    onChange={(event) =>
                      update("seo", { ...config.seo, description: event.target.value })
                    }
                  />
                </Field>
              </div>
            </div>
          ) : null}

          {panel === "sections" ? (
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium">Sections</p>
                <p className="mt-1 text-xs text-muted">
                  {enabledCount} visible on your site. Reorder with the arrows.
                </p>
              </div>
              <div className="space-y-1.5">
                {[...config.sections]
                  .sort((a, b) => a.order - b.order)
                  .map((section: WebsiteSection) => (
                    <div
                      key={section.id}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3 py-2",
                        section.enabled
                          ? "border-line bg-white/70"
                          : "border-dashed border-line bg-paper/40 opacity-60",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSection(section.id)}
                        className={cn(
                          "grid h-5 w-5 place-items-center rounded border",
                          section.enabled
                            ? "border-sage bg-sage text-white"
                            : "border-line bg-white",
                        )}
                        aria-label={`Toggle ${section.title}`}
                      >
                        {section.enabled ? <Check className="h-3 w-3" /> : null}
                      </button>
                      <span className="flex-1 text-xs font-medium">{section.title}</span>
                      <button
                        type="button"
                        onClick={() => moveSection(section.id, -1)}
                        className="text-muted hover:text-ink"
                        aria-label="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(section.id, 1)}
                        className="text-muted hover:text-ink"
                        aria-label="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          ) : null}

          {panel === "domain" ? (
            <div className="space-y-4">
              <p className="text-sm font-medium">Domain</p>
              <div className="rounded-xl border border-line bg-white/70 p-4">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                  Included subdomain
                </p>
                <p className="mt-1 text-sm font-medium">
                  {config.subdomain}.photoshoto.com
                </p>
                <p className="mt-2 text-xs text-muted">
                  Live as soon as you publish. Change the subdomain in Settings.
                </p>
              </div>
              <Field
                label="Custom domain"
                hint="Enter a domain you own. You'll get DNS records to add; SSL is issued automatically."
              >
                <Input
                  value={config.customDomain || ""}
                  onChange={(event) => update("customDomain", event.target.value)}
                  placeholder="aarohisen.com"
                />
              </Field>
              <div className="rounded-xl bg-paper-deep/60 p-4 text-xs leading-relaxed text-muted">
                Custom domains are available on Pro and Studio plans. DNS
                verification runs every few minutes until the record propagates.
                {savedDomain ? ` Current: ${savedDomain}` : ""}
              </div>
            </div>
          ) : null}
        </div>
      </aside>

      <section className="flex min-w-0 flex-col bg-[#eee8de]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#fffdf8] px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-muted">
            <Eye className="h-3.5 w-3.5" />
            Live preview · {activeTemplate.name}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-full border border-line bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewport("desktop")}
                className={cn(
                  "grid h-7 w-8 place-items-center rounded-full",
                  viewport === "desktop" ? "bg-ink text-paper" : "text-muted",
                )}
                aria-label="Desktop preview"
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewport("mobile")}
                className={cn(
                  "grid h-7 w-8 place-items-center rounded-full",
                  viewport === "mobile" ? "bg-ink text-paper" : "text-muted",
                )}
                aria-label="Mobile preview"
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
            </div>
            <Button
              type="submit"
              name="publish"
              value="false"
              variant="secondary"
              size="sm"
              disabled={pending}
            >
              {pending ? "Saving…" : "Save draft"}
            </Button>
            <Button
              type="submit"
              name="publish"
              value="true"
              variant="clay"
              size="sm"
              disabled={pending}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Publish
            </Button>
          </div>
        </div>

        {state.error || state.message ? (
          <div
            className={cn(
              "border-b px-4 py-2.5 text-xs",
              state.error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-sage/40 bg-sage-soft text-sage",
            )}
          >
            {state.error || state.message}
          </div>
        ) : null}

        {demoMode ? (
          <div className="border-b border-gold/40 bg-[#f9f0de] px-4 py-2 text-xs text-[#6d4f1d]">
            Demo preview — connect Supabase to save drafts and publish versions.
          </div>
        ) : null}

        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <div
            className={cn(
              "mx-auto overflow-hidden rounded-xl border border-line bg-white shadow-2xl transition-all",
              viewport === "mobile" ? "max-w-[390px]" : "max-w-full",
            )}
          >
            <div className="pointer-events-none">
              <SiteRenderer
                config={config}
                packages={packages}
                portfolio={portfolio}
                reviews={reviews}
                studioSlug={studioSlug}
                preview
              />
            </div>
          </div>
        </div>
      </section>
    </form>
  );
}
