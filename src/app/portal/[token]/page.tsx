import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { absoluteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PortalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = getSupabaseAdmin();
  if (!admin) notFound();

  const { data: client } = await admin
    .from("clients")
    .select("id, studio_id, name, email, photographer_studios(name,slug,owner_name,phone,email,city)")
    .eq("portal_token", token)
    .maybeSingle<any>();
  if (!client) notFound();

  const studio = client.photographer_studios;
  const [projectsRes, invoicesRes, galleriesRes] = await Promise.all([
    admin.from("projects").select("id,title,genre,event_date,venue,city,status,total_value,amount_paid").eq("client_id", client.id).order("event_date", { ascending: false }),
    admin.from("invoices").select("id,number,status,total_amount,amount_paid,balance_due,due_date,public_token").eq("client_id", client.id).order("issue_date", { ascending: false }),
    admin.from("client_galleries").select("id,title,status,image_count,cover_url,expires_at,share_token").eq("studio_id", client.studio_id).eq("status", "delivered").order("created_at", { ascending: false }),
  ]);

  const projects = projectsRes.data ?? [];
  const invoices = invoicesRes.data ?? [];
  const galleries = galleriesRes.data ?? [];

  return (
    <main className="min-h-screen bg-paper text-ink">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 md:px-8">
        <div className="rounded-2xl border border-line bg-white p-7 shadow-sm">
          <p className="eyebrow">Client portal</p>
          <h1 className="mt-2 font-display text-4xl">Hi, {client.name}</h1>
          <p className="mt-2 text-sm text-muted">
            {studio?.name}{studio?.city ? ` · ${studio.city}` : ""} · {studio?.owner_name || "your photographer"}
          </p>
          {studio?.email || studio?.phone ? (
            <p className="mt-2 text-xs text-muted">{studio.email}{studio.phone ? ` · ${studio.phone}` : ""}</p>
          ) : null}
        </div>

        <section className="space-y-3">
          <h2 className="font-display text-2xl">Projects</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {projects.map((p: any) => (
              <Card key={p.id}><CardBody className="space-y-2 p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{p.title}</p>
                  <Badge tone={p.status === "completed" ? "sage" : "gold"}>{p.status.replace("_"," ")}</Badge>
                </div>
                <p className="text-xs text-muted">{p.genre} · {formatDate(p.event_date)} · {p.venue || p.city || "—"}</p>
                <p className="text-sm text-muted">{formatCurrency(p.amount_paid)} paid of {formatCurrency(p.total_value)}</p>
              </CardBody></Card>
            ))}
            {!projects.length ? <p className="text-sm text-muted">No projects yet.</p> : null}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl">Invoices</h2>
          <div className="space-y-3">
            {invoices.map((inv: any) => (
              <Card key={inv.id}><CardBody className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-medium">{inv.number} <Badge tone={inv.status === "paid" ? "sage" : inv.status === "overdue" ? "danger" : "gold"}>{inv.status}</Badge></p>
                  <p className="text-xs text-muted">Due {formatDate(inv.due_date)} · balance {formatCurrency(inv.balance_due)}</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-xl">{formatCurrency(inv.total_amount)}</p>
                  {inv.public_token ? (
                    <Link href={`/invoice/${inv.public_token}`} className="text-xs text-clay link-underline">View invoice</Link>
                  ) : null}
                </div>
              </CardBody></Card>
            ))}
            {!invoices.length ? <p className="text-sm text-muted">No invoices yet.</p> : null}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl">Galleries</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {galleries.map((g: any) => (
              <Card key={g.id}><CardBody className="space-y-3 p-4">
                {g.cover_url ? <div className="relative aspect-[4/3] overflow-hidden rounded-xl"><Image src={g.cover_url} alt={g.title} fill sizes="33vw" className="object-cover" /></div> : null}
                <div className="space-y-1">
                  <p className="font-medium">{g.title}</p>
                  <p className="text-xs text-muted">{g.image_count} images{g.expires_at ? ` · expires ${formatDate(g.expires_at)}` : ""}</p>
                  {g.share_token ? <Link href={`/gallery/${g.share_token}`} className="text-xs text-clay link-underline">Open gallery</Link> : <p className="text-xs text-muted">Share link not generated yet.</p>}
                </div>
              </CardBody></Card>
            ))}
            {!galleries.length ? <p className="text-sm text-muted">No delivered galleries yet.</p> : null}
          </div>
        </section>
      </div>
    </main>
  );
}
