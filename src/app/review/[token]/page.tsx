import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";

export const dynamic = "force-dynamic";

async function submitReview(formData: FormData) {
  "use server";
  const token = String(formData.get("token") || "");
  const rating = Number(formData.get("rating") || 0);
  const title = String(formData.get("title") || "");
  const body = String(formData.get("body") || "");
  const name = String(formData.get("name") || "");
  const admin = getSupabaseAdmin();
  if (!admin || !token) return;
  await admin.rpc("submit_review", {
    p_token: token,
    p_rating: Math.min(5, Math.max(1, rating)),
    p_title: title,
    p_body: body,
    p_client_name: name,
  });
  revalidatePath(`/review/${token}`);
}

export default async function PublicReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = getSupabaseAdmin();
  if (!admin) notFound();

  const { data: project } = await admin
    .from("projects")
    .select("id, title, studio_id, event_date, clients(name), photographer_studios(name,city)")
    .eq("review_token", token)
    .maybeSingle<any>();

  if (!project) notFound();

  const { data: existing } = await admin
    .from("reviews")
    .select("id, rating, status")
    .eq("project_id", project.id)
    .limit(1);

  return (
    <main className="min-h-screen bg-paper px-4 py-10 text-ink">
      <div className="mx-auto max-w-xl rounded-2xl border border-line bg-white p-8 shadow-sm space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-clay">Share your experience</p>
          <h1 className="mt-2 font-display text-4xl">Review {project.photographer_studios?.name}</h1>
          <p className="mt-2 text-sm text-muted">
            {project.title}{project.event_date ? ` · ${formatDate(project.event_date)}` : ""}
          </p>
        </div>

        {existing?.length ? (
          <div className="rounded-xl bg-paper-deep/60 p-4 text-sm text-muted">
            A review has already been submitted for this shoot. Thank you!
          </div>
        ) : (
          <form action={submitReview} className="space-y-4">
            <input type="hidden" name="token" value={token} />
            <Field label="Your name"><Input name="name" required defaultValue={project.clients?.name || ""} /></Field>
            <Field label="Rating">
              <div className="flex gap-2">
                {[1,2,3,4,5].map((n) => (
                  <label key={n} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm">
                    <input type="radio" name="rating" value={n} required className="accent-[#a9562b]" /> {n}★
                  </label>
                ))}
              </div>
            </Field>
            <Field label="Headline"><Input name="title" placeholder="Worth every rupee" /></Field>
            <Field label="Review"><Textarea name="body" placeholder="What was the experience like?" /></Field>
            <Button type="submit" variant="clay">Submit review</Button>
            <p className="text-xs text-muted">Reviews are verified against this booking and appear once the studio approves them.</p>
          </form>
        )}
      </div>
    </main>
  );
}
