import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSupabaseAdmin, getSupabaseServer, supabaseConfigured } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function accept(formData: FormData) {
  "use server";
  const token = String(formData.get("token") || "");
  const supabase = await getSupabaseServer();
  if (!supabase || !token) return;
  const { error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error) return;
  revalidatePath("/studio/team");
  redirect(`/studio`);
}

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await getCurrentUser();

  if (!supabaseConfigured()) {
    return (
      <main className="min-h-screen bg-paper px-4 py-16 text-ink">
        <div className="mx-auto max-w-lg rounded-2xl border border-line bg-white p-8 text-center">
          <h1 className="font-display text-3xl">Studio invitation</h1>
          <p className="mt-2 text-sm text-muted">Connect Supabase to accept team invitations.</p>
          <Link href="/" className={buttonStyles({ className: "mt-5" })}>Home</Link>
        </div>
      </main>
    );
  }

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
  }

  const admin = getSupabaseAdmin();
  let invite: any = null;
  if (admin) {
    const { data } = await admin
      .from("team_invitations")
      .select("email, role, expires_at, accepted_at, studio_id, photographer_studios(name,slug)")
      .eq("token", token)
      .maybeSingle<any>();
    invite = data;
  }

  return (
    <main className="min-h-screen bg-paper px-4 py-16 text-ink">
      <Card className="mx-auto max-w-lg">
        <CardBody className="space-y-4 p-8 text-center">
          <p className="eyebrow">Team invitation</p>
          <h1 className="font-display text-3xl">{invite?.photographer_studios?.name || "Join a studio"}</h1>
          {invite ? (
            <>
              <p className="text-sm text-muted">
                Invited as <strong>{invite.role}</strong> · {invite.email} · expires {formatDate(invite.expires_at)}
              </p>
              {invite.accepted_at ? (
                <p className="rounded-xl bg-sage-soft px-4 py-3 text-sm text-sage">This invitation has already been accepted.</p>
              ) : (
                <form action={accept}>
                  <input type="hidden" name="token" value={token} />
                  <Button type="submit" variant="clay" className="w-full">Accept invitation</Button>
                </form>
              )}
            </>
          ) : (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              This invitation link is invalid or has expired.
            </p>
          )}
          <p className="text-xs text-muted">Signed in as {user.email}. An invitation only works for its invited email.</p>
        </CardBody>
      </Card>
    </main>
  );
}
