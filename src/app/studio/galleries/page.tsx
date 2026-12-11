import Link from "next/link";
import { resolveStudio } from "@/lib/studio-context";
import { getGalleries, getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { GalleryForm } from "@/components/studio/gallery-form";
import { formatDate } from "@/lib/utils";

export default async function GalleriesPage() {
  const { studio, demoMode } = await resolveStudio();
  const [galleries, projects] = await Promise.all([
    getGalleries(studio.id),
    getProjects(studio.id),
  ]);

  return (
    <div>
      <StudioPageHeader
        eyebrow="Delivery"
        title="Galleries"
        description="Deliver private galleries with expiry, downloads and proofing."
        actions={<Link href="/studio/galleries/new" className={buttonStyles({ variant: "primary" })}>New gallery</Link>}
      />
      <div className="space-y-6 px-6 py-8 md:px-10">
        <GalleryForm demoMode={demoMode} projects={projects} />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {galleries.map((g) => (
            <Link key={g.id} href={`/studio/galleries/${g.id}`} className="block">
              <Card className="transition hover:border-clay/50">
                <CardBody className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-xl">{g.title}</p>
                      <p className="text-xs text-muted">{g.clientName}</p>
                    </div>
                    <Badge tone={g.status === "delivered" ? "sage" : "gold"}>{g.status}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>{g.imageCount} images</span>
                    {g.expiresAt ? <span>expires {formatDate(g.expiresAt)}</span> : <span>no expiry</span>}
                  </div>
                </CardBody>
              </Card>
            </Link>
          ))}
          {!galleries.length ? (
            <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted md:col-span-2 xl:col-span-3">
              No galleries yet. Create one for a delivered project and share the private link.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
