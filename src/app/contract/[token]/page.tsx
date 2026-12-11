import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export const dynamic = "force-dynamic";

async function sign(formData: FormData) {
  "use server";
  const token = String(formData.get("token") || "");
  const name = String(formData.get("name") || "");
  const email = String(formData.get("email") || "");
  const signature = String(formData.get("signature") || name);
  const admin = getSupabaseAdmin();
  if (!admin || !token) return;
  await admin.rpc("sign_contract", { p_token: token, p_signer_name: name, p_signer_email: email, p_signature_data: signature });
  revalidatePath(`/contract/${token}`);
}

export default async function PublicContractPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = getSupabaseAdmin();
  if (!admin) notFound();
  const { data } = await admin.from("contracts").select("*, photographer_studios(name,city,email,phone)").eq("public_token", token).maybeSingle<any>();
  if (!data) notFound();
  const studio = data.photographer_studios;

  return (
    <main className="min-h-screen bg-paper px-4 py-10 text-ink">
      <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-8 shadow-sm space-y-6">
        <div className="flex items-start justify-between gap-6 border-b border-line pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-clay">Contract</p>
            <h1 className="mt-2 font-display text-4xl">{data.title}</h1>
            <p className="mt-2 text-sm text-muted">For {data.client_name} · {formatDate(data.created_at)}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.12em] text-muted">Status: {data.status}</p>
          </div>
          <div className="text-right text-sm">
            <p className="font-medium">{studio?.name}</p>
            {studio?.city ? <p className="text-muted">{studio.city}</p> : null}
            {studio?.email ? <p className="text-muted">{studio.email}</p> : null}
          </div>
        </div>

        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink-soft">{data.body}</pre>

        {data.status === "signed" ? (
          <div className="rounded-xl bg-sage-soft/60 border border-sage/30 p-4 text-sm">
            <p className="font-medium text-sage">Signed by {data.signer_name}</p>
            <p className="mt-1 text-muted">Signed at {formatDate(data.signed_at, true)}. Document hash: <span className="break-all font-mono text-xs">{data.document_hash}</span></p>
          </div>
        ) : (
          <form action={sign} className="space-y-4 border-t border-line pt-5">
            <input type="hidden" name="token" value={token} />
            <p className="text-sm font-medium">Sign this agreement</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name"><Input name="name" required defaultValue={data.client_name || ""} /></Field>
              <Field label="Email"><Input name="email" type="email" defaultValue={data.client_email || ""} /></Field>
            </div>
            <Field label="Type your signature (full name)"><Input name="signature" required placeholder="Your full legal name" /></Field>
            <Button type="submit" variant="clay">Sign contract</Button>
            <p className="text-xs text-muted">By signing you agree to the terms above. A timestamped audit record is stored.</p>
          </form>
        )}
      </div>
    </main>
  );
}
