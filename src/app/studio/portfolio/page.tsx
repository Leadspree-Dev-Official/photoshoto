import Image from "next/image";
import { Trash2 } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { CURRENT_STUDIO } from "@/lib/demo";
import { getSupabaseServer } from "@/lib/supabase/server";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { PortfolioForm } from "@/components/studio/portfolio-form";
import { deletePortfolioAssetAction } from "./actions";
import type { PortfolioImage } from "@/lib/types";

export default async function PortfolioPage() {
  const { studio, demoMode } = await resolveStudio();
  const supabase = await getSupabaseServer();
  let images: PortfolioImage[] = demoMode ? CURRENT_STUDIO.portfolio : [];

  if (!demoMode && supabase) {
    const { data } = await supabase
      .from("portfolio_assets")
      .select("id, url, thumb_url, alt_text, caption, collection_id")
      .eq("studio_id", studio.id)
      .order("created_at", { ascending: false });
    images = (data ?? []).map((row: any) => ({
      id: row.id,
      url: row.url,
      thumbUrl: row.thumb_url ?? undefined,
      alt: row.alt_text ?? "Portfolio image",
      caption: row.caption ?? undefined,
      collection: row.collection_id ?? undefined,
    }));
  }

  const collections = images.reduce<Record<string, typeof images>>((map, image) => {
    const key = image.collection || "Portfolio";
    map[key] = map[key] ? [...map[key], image] : [image];
    return map;
  }, {});

  return (
    <div>
      <StudioPageHeader
        eyebrow="Your work"
        title="Portfolio"
        description="Collections here flow straight into the marketplace profile and your website."
        badge={{ label: `${images.length} images`, tone: "neutral" }}
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        <PortfolioForm demoMode={demoMode} />

        {Object.entries(collections).map(([collection, items]) => (
          <section key={collection} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">{collection}</h2>
              <Badge tone="neutral">{items.length} frames</Badge>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((image) => (
                <div key={image.id} className="group relative overflow-hidden rounded-2xl border border-line bg-white">
                  <div className="relative aspect-[4/5]">
                    <Image src={image.thumbUrl || image.url} alt={image.alt} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                    <p className="truncate text-xs text-muted">{image.alt}</p>
                    <div className="flex items-center gap-1">
                      <Badge tone="sage">public</Badge>
                      {!demoMode ? (
                        <form action={deletePortfolioAssetAction}>
                          <input type="hidden" name="id" value={image.id} />
                          <button type="submit" className="rounded-lg p-1.5 text-muted hover:bg-paper-deep hover:text-red-700" aria-label="Delete image">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        {!images.length ? (
          <Card>
            <CardBody className="p-10 text-center text-sm text-muted">
              No portfolio images yet. Add an image URL now; Supabase Storage upload can be connected later without changing this UI.
            </CardBody>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
