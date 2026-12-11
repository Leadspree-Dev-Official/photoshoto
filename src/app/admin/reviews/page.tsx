import { getSupabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Stars } from "@/components/ui/stars";
import { formatDate } from "@/lib/utils";
import { moderateReviewAdminAction } from "../actions";

export default async function AdminReviewsPage() {
  let reviews: any[] = [];
  if (supabaseConfigured()) {
    const admin = getSupabaseAdmin();
    if (admin) {
      const { data } = await admin
        .from("reviews")
        .select("id,client_name,rating,title,body,status,verified,created_at,studio_id,photographer_studios(name,slug)")
        .order("created_at", { ascending: false })
        .limit(100);
      reviews = data ?? [];
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Moderation</p>
        <h1 className="mt-2 font-display text-4xl">Reviews</h1>
        <p className="mt-2 text-sm text-muted">Approve or reject submitted reviews.</p>
      </div>
      <div className="space-y-3">
        {reviews.map((r) => (
          <Card key={r.id}>
            <CardBody className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{r.client_name} <span className="text-muted">→ {r.photographer_studios?.name || r.studio_id}</span></p>
                  <div className="mt-1 flex items-center gap-2"><Stars rating={Number(r.rating)} /><Badge tone={r.status === 'approved' ? 'sage' : r.status === 'rejected' ? 'danger' : 'gold'}>{r.status}</Badge>{r.verified ? <Badge tone="neutral">verified</Badge> : null}</div>
                  <p className="mt-1 text-xs text-muted">{formatDate(r.created_at)}</p>
                </div>
                <div className="flex gap-2">
                  {r.status !== 'approved' ? <form action={moderateReviewAdminAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="approved" /><Button type="submit" size="sm" variant="clay" disabled={!supabaseConfigured()}>Approve</Button></form> : null}
                  {r.status !== 'rejected' ? <form action={moderateReviewAdminAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="rejected" /><Button type="submit" size="sm" variant="secondary" disabled={!supabaseConfigured()}>Reject</Button></form> : null}
                </div>
              </div>
              {r.title ? <p className="text-sm font-medium">{r.title}</p> : null}
              {r.body ? <p className="text-sm text-muted">{r.body}</p> : null}
            </CardBody>
          </Card>
        ))}
        {!reviews.length ? <p className="text-sm text-muted">No reviews found (connect Supabase for live moderation).</p> : null}
      </div>
    </div>
  );
}
