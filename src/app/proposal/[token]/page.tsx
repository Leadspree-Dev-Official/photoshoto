import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

async function respond(formData: FormData) {
  "use server";
  const token = String(formData.get("token") || "");
  const accept = String(formData.get("accept") || "") === "true";
  const admin = getSupabaseAdmin();
  if (!admin || !token) return;
  await admin.rpc("respond_proposal", { p_token: token, p_accept: accept });
  revalidatePath(`/proposal/${token}`);
}

export default async function PublicProposalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = getSupabaseAdmin();
  if (!admin) notFound();
  const { data } = await admin.from("proposals").select("*, photographer_studios(name,city,email,phone)").eq("public_token", token).maybeSingle<any>();
  if (!data) notFound();
  const studio = data.photographer_studios;

  return (
    <main className="min-h-screen bg-paper px-4 py-10 text-ink">
      <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-8 shadow-sm space-y-6">
        <div className="flex items-start justify-between gap-6 border-b border-line pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-clay">Proposal</p>
            <h1 className="mt-2 font-display text-4xl">{data.title}</h1>
            <p className="mt-2 text-sm text-muted">For {data.client_name} · Issued {formatDate(data.issue_date)}{data.valid_until ? ` · Valid until ${formatDate(data.valid_until)}` : ""}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.12em] text-muted">Status: {data.status}</p>
          </div>
          <div className="text-right text-sm">
            <p className="font-medium">{studio?.name}</p>
            {studio?.city ? <p className="text-muted">{studio.city}</p> : null}
            {studio?.email ? <p className="text-muted">{studio.email}</p> : null}
          </div>
        </div>

        {data.summary ? <p className="whitespace-pre-wrap text-sm leading-relaxed">{data.summary}</p> : null}
        {data.terms ? <p className="whitespace-pre-wrap text-sm text-muted">{data.terms}</p> : null}

        <div className="flex items-center justify-between border-t border-line pt-4">
          <span className="text-muted">Total</span>
          <span className="font-display text-3xl">{formatCurrency(Number(data.total_amount), data.currency || "INR")}</span>
        </div>

        {data.status === "sent" || data.status === "draft" ? (
          <div className="flex flex-wrap gap-3">
            <form action={respond}><input type="hidden" name="token" value={token} /><input type="hidden" name="accept" value="true" /><Button type="submit" variant="clay">Accept proposal</Button></form>
            <form action={respond}><input type="hidden" name="token" value={token} /><input type="hidden" name="accept" value="false" /><Button type="submit" variant="secondary">Decline</Button></form>
          </div>
        ) : (
          <p className="rounded-xl bg-paper-deep/50 px-4 py-3 text-sm text-muted">This proposal has been {data.status}.</p>
        )}
      </div>
    </main>
  );
}
