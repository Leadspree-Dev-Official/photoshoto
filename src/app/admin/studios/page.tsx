import { DEMO_STUDIOS } from "@/lib/demo";
import { getSupabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, Input } from "@/components/ui/field";
import { formatDate } from "@/lib/utils";
import { updateStudioAdminAction } from "../actions";

export default async function AdminStudiosPage() {
  let studios: any[] = DEMO_STUDIOS.map((s) => ({
    id: s.id, name: s.name, slug: s.slug, city: s.city, status: s.status,
    verification: s.verification, plan_code: "pro", featured_until: null, created_at: "2026-01-01",
  }));

  if (supabaseConfigured()) {
    const admin = getSupabaseAdmin();
    if (admin) {
      const { data } = await admin
        .from("photographer_studios")
        .select("id,name,slug,city,status,verification,plan_code,featured_until,created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      studios = data ?? studios;
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Studios</p>
        <h1 className="mt-2 font-display text-4xl">Studios</h1>
        <p className="mt-2 text-sm text-muted">Approve, verify, change plan, or feature a studio.</p>
      </div>

      <div className="space-y-3">
        {studios.map((s) => (
          <Card key={s.id}>
            <CardBody className="flex flex-wrap items-start justify-between gap-4 p-5">
              <div>
                <p className="font-medium">{s.name}</p>
                <p className="text-xs text-muted">{s.slug} · {s.city || "—"} · {formatDate(s.created_at)}</p>
                <div className="mt-2 flex gap-2">
                  <Badge tone={s.status === "active" ? "sage" : "gold"}>{s.status}</Badge>
                  <Badge tone={s.verification === "verified" ? "sage" : "neutral"}>{s.verification}</Badge>
                  <Badge tone="neutral">{s.plan_code}</Badge>
                </div>
              </div>
              <form action={updateStudioAdminAction} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={s.id} />
                <label className="text-xs text-muted">Status
                  <Select name="status" defaultValue={s.status} className="mt-1 h-9 w-36">
                    {['pending_review','active','suspended','archived'].map((v) => <option key={v} value={v}>{v}</option>)}
                  </Select>
                </label>
                <label className="text-xs text-muted">Verification
                  <Select name="verification" defaultValue={s.verification} className="mt-1 h-9 w-32">
                    {['pending','verified','rejected'].map((v) => <option key={v} value={v}>{v}</option>)}
                  </Select>
                </label>
                <label className="text-xs text-muted">Plan
                  <Select name="plan_code" defaultValue={s.plan_code} className="mt-1 h-9 w-36">
                    {['free','verified','pro','studio_plus'].map((v) => <option key={v} value={v}>{v}</option>)}
                  </Select>
                </label>
                <label className="text-xs text-muted">Featured until
                  <Input name="featured_until" type="date" className="mt-1 h-9 w-40" />
                </label>
                <Button type="submit" variant="secondary" size="sm" disabled={!supabaseConfigured()}>Save</Button>
              </form>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
