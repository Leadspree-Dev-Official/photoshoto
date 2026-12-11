import { resolveStudio } from "@/lib/studio-context";
import { getSupabaseServer } from "@/lib/supabase/server";
import { CURRENT_STUDIO } from "@/lib/demo";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Stars } from "@/components/ui/stars";
import { formatDate } from "@/lib/utils";
import { moderateReviewAction } from "./actions";

export default async function ReviewsPage() {
  const { studio, demoMode } = await resolveStudio();
  const supabase = await getSupabaseServer();

  let reviews: any[] = [];
  if (!demoMode && supabase) {
    const { data } = await supabase
      .from("reviews")
      .select("*")
      .eq("studio_id", studio.id)
      .order("created_at", { ascending: false });
    reviews = data ?? [];
  } else {
    reviews = CURRENT_STUDIO.reviews.map((r) => ({
      id: r.id, client_name: r.clientName, rating: r.rating, title: r.title,
      body: r.body, created_at: r.date, status: "approved", verified: r.verified,
    }));
  }

  const pending = reviews.filter((r) => r.status === "pending");
  const approved = reviews.filter((r) => r.status === "approved");
  const rejected = reviews.filter((r) => r.status === "rejected");

  return (
    <div>
      <StudioPageHeader
        eyebrow="Reviews"
        title="Reviews"
        description="Approve verified client reviews. Approved reviews update your marketplace rating."
        badge={{ label: `${pending.length} pending`, tone: "gold" }}
      />
      <div className="grid gap-4 px-6 py-8 sm:grid-cols-3 md:px-10">
        {[{ label: "Approved", count: approved.length, tone: "sage" }, { label: "Pending", count: pending.length, tone: "gold" }, { label: "Rejected", count: rejected.length, tone: "neutral" }].map((s) => (
          <Card key={s.label}><CardBody className="p-5">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">{s.label}</p>
            <p className="mt-1.5 font-display text-2xl">{s.count}</p>
          </CardBody></Card>
        ))}
      </div>

      <div className="space-y-3 px-6 pb-10 md:px-10">
        {reviews.map((review) => (
          <Card key={review.id}>
            <CardBody className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{review.client_name}</p>
                    <Stars rating={Number(review.rating)} />
                    <Badge tone={review.status === "approved" ? "sage" : review.status === "rejected" ? "danger" : "gold"}>{review.status}</Badge>
                    {review.verified ? <Badge tone="neutral">verified</Badge> : null}
                  </div>
                  <p className="mt-1 text-xs text-muted">{formatDate(review.created_at)}</p>
                </div>
                {!demoMode && review.status !== "approved" ? (
                  <form action={moderateReviewAction}>
                    <input type="hidden" name="id" value={review.id} />
                    <input type="hidden" name="status" value="approved" />
                    <Button type="submit" variant="clay" size="sm">Approve</Button>
                  </form>
                ) : null}
                {!demoMode && review.status !== "rejected" ? (
                  <form action={moderateReviewAction}>
                    <input type="hidden" name="id" value={review.id} />
                    <input type="hidden" name="status" value="rejected" />
                    <Button type="submit" variant="secondary" size="sm">Reject</Button>
                  </form>
                ) : null}
              </div>
              {review.title ? <p className="text-sm font-medium">{review.title}</p> : null}
              {review.body ? <p className="text-sm leading-relaxed text-ink-soft">{review.body}</p> : null}
            </CardBody>
          </Card>
        ))}
        {!reviews.length ? (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">
            No reviews yet. Request a review from a delivered project to collect one.
          </div>
        ) : null}
      </div>
    </div>
  );
}
