import Link from "next/link";
import { DEMO_STUDIOS } from "@/lib/demo";
import { getSupabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export default async function AdminOverviewPage() {
  let studios: any[] = DEMO_STUDIOS.map((s) => ({
    id: s.id, name: s.name, slug: s.slug, city: s.city, status: s.status,
    verification: s.verification, plan_code: "pro", created_at: "2026-01-01",
  }));
  let reviews: any[] = [];

  if (supabaseConfigured()) {
    const admin = getSupabaseAdmin();
    if (admin) {
      const [s, r] = await Promise.all([
        admin.from("photographer_studios").select("id,name,slug,city,status,verification,plan_code,created_at").order("created_at", { ascending: false }).limit(20),
        admin.from("reviews").select("id,client_name,rating,title,status,created_at,studio_id").order("created_at", { ascending: false }).limit(10),
      ]);
      studios = s.data ?? studios;
      reviews = r.data ?? [];
    }
  }

  const pendingStudios = studios.filter((s) => s.status === "pending_review" || s.verification === "pending");
  const pendingReviews = reviews.filter((r) => r.status === "pending");

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Overview</p>
        <h1 className="mt-2 font-display text-4xl">Platform admin</h1>
        <p className="mt-2 text-sm text-muted">Approve studios, verify profiles, moderate reviews, manage plans/featured. (Writes require Supabase service role + platform admin.)</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Studios", value: studios.length },
          { label: "Pending studio review", value: pendingStudios.length },
          { label: "Pending reviews", value: pendingReviews.length },
          { label: "Verified studios", value: studios.filter((s) => s.verification === "verified").length },
        ].map((m) => (
          <Card key={m.label}><CardBody className="p-5">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">{m.label}</p>
            <p className="mt-1.5 font-display text-2xl">{m.value}</p>
          </CardBody></Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex items-center justify-between"><CardTitle>Needs attention</CardTitle><Link href="/admin/studios" className="text-xs text-clay link-underline">All studios</Link></CardHeader>
        <CardBody className="space-y-3">
          {pendingStudios.slice(0, 8).map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white/60 p-4">
              <div>
                <p className="text-sm font-medium">{s.name}</p>
                <p className="text-xs text-muted">{s.city || "—"} · {s.slug} · {formatDate(s.created_at)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="gold">{s.status}</Badge>
                <Badge tone={s.verification === "verified" ? "sage" : "neutral"}>{s.verification}</Badge>
                <Link href="/admin/studios" className="text-xs text-clay link-underline">Review</Link>
              </div>
            </div>
          ))}
          {!pendingStudios.length ? <p className="text-sm text-muted">No studios waiting for review.</p> : null}
        </CardBody>
      </Card>
    </div>
  );
}
