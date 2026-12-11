import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getGalleries } from "@/lib/studio-data";
import { getSupabaseServer } from "@/lib/supabase/server";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { formatDate } from "@/lib/utils";
import { addGalleryAssetAction, deleteGalleryAssetAction, deleteGalleryAction, ensureGalleryShareAction, setGalleryPasswordAction, updateGalleryAction } from "../actions";

export default async function GalleryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { studio, demoMode } = await resolveStudio();
  const galleries = await getGalleries(studio.id);
  const gallery = galleries.find((g) => g.id === id);
  if (!gallery) notFound();

  const supabase = await getSupabaseServer();
  let assets: any[] = [];
  let shareToken: string | null = null;
  let passwordProtected = false;
  let selections: any[] = [];
  if (!demoMode && supabase) {
    const [{ data }, { data: g }, { data: sel }] = await Promise.all([
      supabase
        .from("gallery_assets")
        .select("id, url, thumb_url, filename, sort_order")
        .eq("gallery_id", gallery.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("client_galleries")
        .select("share_token,password_hash")
        .eq("id", gallery.id)
        .eq("studio_id", studio.id)
        .maybeSingle<any>(),
      supabase
        .from("gallery_selections")
        .select("id,status,comment,client_email,created_at,asset_id")
        .eq("gallery_id", gallery.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    assets = data ?? [];
    shareToken = g?.share_token ?? null;
    passwordProtected = Boolean(g?.password_hash);
    selections = sel ?? [];
  }

  return (
    <div>
      <StudioPageHeader
        eyebrow="Gallery"
        title={gallery.title}
        description={`${gallery.clientName}${gallery.expiresAt ? ` · expires ${formatDate(gallery.expiresAt)}` : ""}`}
        badge={{ label: gallery.status, tone: gallery.status === "delivered" ? "sage" : "gold" }}
        actions={
          <Link href="/studio/galleries" className={buttonStyles({ variant: "ghost", size: "sm" })}>
            <ArrowLeft className="h-4 w-4" /> Galleries
          </Link>
        }
      />
      <div className="grid gap-6 px-6 py-8 lg:grid-cols-[1.4fr_1fr] md:px-10">
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Images ({assets.length || gallery.imageCount})</CardTitle></CardHeader>
            <CardBody className="space-y-4">
              {!demoMode ? (
                <form action={addGalleryAssetAction} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="galleryId" value={gallery.id} />
                  <Input name="url" type="url" required placeholder="Image URL" className="min-w-64 flex-1" />
                  <Button type="submit" variant="secondary" size="sm">Add image</Button>
                </form>
              ) : null}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {assets.map((asset) => (
                  <div key={asset.id} className="relative overflow-hidden rounded-xl border border-line bg-white">
                    <div className="relative aspect-[4/3]">
                      <Image src={asset.thumb_url || asset.url} alt={asset.filename || "Gallery image"} fill sizes="33vw" className="object-cover" />
                    </div>
                    {!demoMode ? (
                      <form action={deleteGalleryAssetAction} className="absolute right-2 top-2">
                        <input type="hidden" name="galleryId" value={gallery.id} />
                        <input type="hidden" name="id" value={asset.id} />
                        <button type="submit" className="rounded-full bg-white/90 p-1.5 text-muted hover:text-red-700" aria-label="Delete image">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : null}
                  </div>
                ))}
              </div>
              {!assets.length ? <p className="text-sm text-muted">No images yet. Add URLs now; storage upload can be wired later.</p> : null}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Client share link</CardTitle></CardHeader>
            <CardBody className="space-y-3">
              {shareToken ? (
                <p className="break-all rounded-xl bg-paper-deep/50 px-3 py-2 text-xs text-clay">
                  {`${process.env.NEXT_PUBLIC_APP_URL || ""}/gallery/${shareToken}`}
                </p>
              ) : (
                <p className="text-sm text-muted">Generate a private gallery link for the client.</p>
              )}
              <div className="flex flex-wrap gap-2">
                <form action={ensureGalleryShareAction}>
                  <input type="hidden" name="galleryId" value={gallery.id} />
                  <Button type="submit" variant="secondary" size="sm" disabled={demoMode}>{shareToken ? "Refresh link" : "Generate link"}</Button>
                </form>
              </div>
              <form action={setGalleryPasswordAction} className="space-y-2 border-t border-line pt-3">
                <input type="hidden" name="galleryId" value={gallery.id} />
                <p className="text-xs text-muted">{passwordProtected ? "Password is set. Enter a new one to replace, or leave empty to remove." : "Optional password (leave empty for no password)."}</p>
                <div className="flex gap-2">
                  <Input name="password" type="password" placeholder="Gallery password" className="flex-1" />
                  <Button type="submit" variant="secondary" size="sm" disabled={demoMode}>Save</Button>
                </div>
              </form>
              {demoMode ? <p className="text-xs text-muted">Connect Supabase to generate links/passwords.</p> : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Client selections</CardTitle></CardHeader>
            <CardBody className="space-y-3">
              {selections.length ? selections.map((s) => (
                <div key={s.id} className="rounded-xl border border-line bg-white/60 p-3 text-xs">
                  <p className="font-medium text-ink">{s.status}{s.client_email ? ` · ${s.client_email}` : ""}</p>
                  {s.comment ? <p className="mt-1 text-muted">{s.comment}</p> : null}
                  <p className="mt-1 text-muted">{formatDate(s.created_at, true)}</p>
                </div>
              )) : <p className="text-sm text-muted">No selections yet. Favorites/comments from the public gallery appear here.</p>}
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Delivery settings</CardTitle></CardHeader>
            <CardBody>
              <form action={updateGalleryAction} className="space-y-4">
                <input type="hidden" name="id" value={gallery.id} />
                <Field label="Status">
                  <Select name="status" defaultValue={gallery.status}>
                    <option value="draft">Draft</option>
                    <option value="delivered">Delivered</option>
                    <option value="expired">Expired</option>
                    <option value="archived">Archived</option>
                  </Select>
                </Field>
                <Field label="Expiry"><Input name="expiresAt" type="date" /></Field>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="downloadEnabled" defaultChecked className="accent-[#a9562b]" /> Downloads enabled</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="watermarkEnabled" defaultChecked className="accent-[#a9562b]" /> Watermark previews</label>
                <Button type="submit" variant="clay" size="sm" disabled={demoMode}>Save settings</Button>
              </form>
            </CardBody>
          </Card>
          <Card>
            <CardHeader><CardTitle>Danger zone</CardTitle></CardHeader>
            <CardBody>
              <form action={deleteGalleryAction}>
                <input type="hidden" name="id" value={gallery.id} />
                <Button type="submit" variant="secondary" size="sm" disabled={demoMode}>Delete gallery</Button>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
