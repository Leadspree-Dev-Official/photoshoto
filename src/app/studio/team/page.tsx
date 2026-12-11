import { resolveStudio } from "@/lib/studio-context";
import { getSupabaseServer } from "@/lib/supabase/server";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TeamInviteForm } from "@/components/studio/team-invite-form";
import { TeamMemberRow } from "@/components/studio/team-member-row";
import { cancelInviteAction } from "./actions";
import { formatDate } from "@/lib/utils";

export default async function TeamPage() {
  const { studio, demoMode } = await resolveStudio();
  const supabase = await getSupabaseServer();

  let members: any[] = [];
  let invites: any[] = [];
  if (!demoMode && supabase) {
    const [m, i] = await Promise.all([
      supabase.from("photographer_members").select("user_id, role, status, created_at, profiles(full_name,email)").eq("studio_id", studio.id).order("created_at", { ascending: true }),
      supabase.from("team_invitations").select("id,email,role,token,expires_at,accepted_at,created_at").eq("studio_id", studio.id).order("created_at", { ascending: false }),
    ]);
    members = m.data ?? [];
    invites = i.data ?? [];
  } else {
    members = [{ user_id: "demo-owner", role: "owner", status: "active", created_at: new Date().toISOString(), profiles: { full_name: studio.owner_name, email: studio.email } }];
  }

  return (
    <div>
      <StudioPageHeader eyebrow="Team" title="Team" description="Invite collaborators and manage roles. (Permissions enforcement is Supabase-ready/backend-pending.)" />
      <div className="grid gap-6 px-6 py-8 lg:grid-cols-[1.2fr_1fr] md:px-10">
        <Card>
          <CardHeader><CardTitle>Members</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            {members.map((m) => (
              <TeamMemberRow key={m.user_id} member={m} demoMode={demoMode} />
            ))}
            {!members.length ? <p className="text-sm text-muted">No members found.</p> : null}
          </CardBody>
        </Card>

        <div className="space-y-6">
          <TeamInviteForm demoMode={demoMode} />
          <Card>
            <CardHeader><CardTitle>Pending invites</CardTitle></CardHeader>
            <CardBody className="space-y-3">
              {invites.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white/60 p-4">
                  <div>
                    <p className="text-sm font-medium">{inv.email}</p>
                    <p className="text-xs text-muted">{inv.role} · expires {formatDate(inv.expires_at)}</p>
                    <p className="mt-1 break-all text-[11px] text-clay">{`${process.env.NEXT_PUBLIC_APP_URL || ""}/invite/${inv.token}`}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={inv.accepted_at ? "sage" : "gold"}>{inv.accepted_at ? "accepted" : "pending"}</Badge>
                    {!demoMode && !inv.accepted_at ? (
                      <form action={cancelInviteAction}>
                        <input type="hidden" name="id" value={inv.id} />
                        <button type="submit" className="rounded-lg px-2 py-1 text-xs text-muted hover:bg-paper-deep hover:text-red-700">Cancel</button>
                      </form>
                    ) : null}
                  </div>
                </div>
              ))}
              {!invites.length ? <p className="text-sm text-muted">No invites yet.</p> : null}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
