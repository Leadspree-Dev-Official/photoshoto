import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { DEMO_GALLERIES } from "@/lib/demo";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function submitSelection(formData: FormData) {
  "use server";
  const token = String(formData.get("token") || "");
  const assetId = String(formData.get("assetId") || "");
  const comment = String(formData.get("comment") || "");
  const admin = getSupabaseAdmin();
  if (!admin || !token || !assetId) return;
  await admin.rpc("submit_gallery_selection", {
    p_token: token,
    p_asset_id: assetId,
    p_status: "favorite",
    p_comment: comment || null,
    p_client_email: null,
  });
  redirect(`/gallery/${token}?saved=1`);
}

export default async function PublicGalleryPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ err?: string; saved?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const admin = getSupabaseAdmin();

  // Demo fallback (no Supabase service role): show a demo gallery by id.
  if (!admin) {
    const gallery = DEMO_GALLERIES.find((g) => g.id === token) || DEMO_GALLERIES[0];
    if (!gallery) notFound();
    const demoAssets = Array.from({ length: Math.min(gallery.imageCount, 9) }).map((_, i) => ({
      id: `${gallery.id}-${i}`,
      url: gallery.coverUrl,
      thumb_url: gallery.coverUrl,
      filename: `Photo ${i + 1}.jpg`,
    }));
    return (
      <main className="min-h-screen bg-[#faf8f4] text-ink">
        <div className="mx-auto max-w-6xl px-4 py-10 md:px-8">
          <div className="mb-8 space-y-2">
            <p className="eyebrow">Private gallery · demo</p>
            <h1 className="font-display text-4xl">{gallery.title}</h1>
            <p className="text-sm text-muted">{gallery.clientName}{gallery.expiresAt ? ` · expires ${formatDate(gallery.expiresAt)}` : ""}</p>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {demoAssets.map((asset) => (
              <div key={asset.id} className="overflow-hidden rounded-xl border border-line bg-white">
                <div className="relative aspect-[4/5]"><Image src={asset.thumb_url} alt={asset.filename} fill sizes="(max-width:768px) 50vw, 33vw" className="object-cover" /></div>
                <div className="p-3 text-xs text-muted">{asset.filename}</div>
              </div>
            ))}
          </div>
          <p className="mt-8 text-xs text-muted">Demo gallery preview. Connect Supabase for real share links, passwords and proofing selections.</p>
        </div>
      </main>
    );
  }

  const { data: gallery } = await admin
    .from("client_galleries")
    .select("id,title,client_name,status,expires_at,download_enabled,watermark_enabled,password_hash,share_token")
    .or(`share_token.eq.${token},id.eq.${token}`)
    .maybeSingle<any>();

  if (!gallery) notFound();
  const expired = gallery.expires_at && new Date(gallery.expires_at) < new Date();
  const passwordRequired = Boolean(gallery.password_hash);
  const cookieStore = await cookies();
  const unlocked = !passwordRequired || cookieStore.get(`gallery_access_${gallery.id}`)?.value === "1";
  const available = gallery.status === "delivered" && !expired;

  let assets: any[] = [];
  if (available && unlocked) {
    const { data } = await admin
      .from("gallery_assets")
      .select("id,url,thumb_url,filename")
      .eq("gallery_id", gallery.id)
      .order("sort_order", { ascending: true });
    assets = data ?? [];
  }

  return (
    <main className="min-h-screen bg-[#faf8f4] text-ink">
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-8">
        <div className="mb-8 space-y-2">
          <p className="eyebrow">Private gallery</p>
          <h1 className="font-display text-4xl">{gallery.title}</h1>
          <p className="text-sm text-muted">
            {gallery.client_name || "Client gallery"}
            {gallery.expires_at ? ` · expires ${formatDate(gallery.expires_at)}` : ""}
          </p>
          {sp.saved ? <p className="text-sm text-sage">Selection saved. The studio can see your favorites.</p> : null}
        </div>

        {!available ? (
          <Card><CardBody className="p-8 text-sm text-muted">
            {expired ? "This gallery has expired." : "This gallery is not available yet."}
          </CardBody></Card>
        ) : passwordRequired && !unlocked ? (
          <Card className="max-w-md"><CardBody className="space-y-4 p-8">
            <p className="text-sm text-muted">This gallery is password protected.</p>
            {sp.err ? <p className="text-sm text-red-700">Incorrect password.</p> : null}
            <form action={async (formData: FormData) => {
              "use server";
              const pw = String(formData.get("password") || "");
              const { redirect } = await import("next/navigation");
              const { cookies } = await import("next/headers");
              const { getSupabaseAdmin } = await import("@/lib/supabase/server");
              const admin = getSupabaseAdmin();
              if (!admin) return;
              const { data: g } = await admin.from("client_galleries").select("id").or(`share_token.eq.${token},id.eq.${token}`).maybeSingle<any>();
              const { error } = await admin.rpc("verify_gallery_access", { p_token: token, p_password: pw });
              if (error || !g) redirect(`/gallery/${token}?err=1`);
              const c = await cookies();
              c.set(`gallery_access_${g.id}`, "1", { httpOnly: true, sameSite: "lax", path: `/gallery/${token}`, maxAge: 60 * 60 * 24 });
              redirect(`/gallery/${token}`);
            }} className="space-y-3">
              <Input name="password" type="password" placeholder="Password" required />
              <Button type="submit" variant="clay">View gallery</Button>
            </form>
          </CardBody></Card>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {assets.map((asset) => (
                <div key={asset.id} className="group relative overflow-hidden rounded-xl border border-line bg-white">
                  <div className="relative aspect-[4/5]">
                    <Image src={asset.thumb_url || asset.url} alt={asset.filename || "Gallery photo"} fill sizes="(max-width:768px) 50vw, 33vw" className="object-cover" />
                  </div>
                  <div className="space-y-2 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-muted">{asset.filename || "Photo"}</span>
                      {gallery.download_enabled ? (
                        <a href={asset.url} download target="_blank" rel="noreferrer" className="text-xs text-clay link-underline">Download</a>
                      ) : null}
                    </div>
                    <form action={submitSelection} className="flex gap-2">
                      <input type="hidden" name="token" value={token} />
                      <input type="hidden" name="assetId" value={asset.id} />
                      <Input name="comment" placeholder="Note (optional)" className="h-8 text-xs" />
                      <Button type="submit" variant="secondary" size="sm" className="h-8 px-2 text-xs">Favorite</Button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
            {!assets.length ? <p className="text-sm text-muted">No photos in this gallery yet.</p> : null}
            <p className="mt-8 text-xs text-muted">
              {gallery.watermark_enabled ? "Preview images may be watermarked. " : ""}
              {gallery.download_enabled ? "Downloads enabled." : "Downloads disabled by studio."}
            </p>
          </>
        )}
      </div>
    </main>
  );
}
