"use client";

import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/field";
import { formatDate } from "@/lib/utils";
import { updateMemberRoleAction, removeMemberAction } from "@/app/studio/team/actions";

const ROLES = ["manager", "photographer", "editor", "assistant", "accountant"];

export function TeamMemberRow({
  member,
  demoMode,
}: {
  member: { user_id: string; role: string; status: string; created_at: string; profiles?: { full_name?: string | null; email?: string | null } | null };
  demoMode: boolean;
}) {
  const isOwner = member.role === "owner";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white/60 p-4">
      <div>
        <p className="text-sm font-medium">{member.profiles?.full_name || member.profiles?.email || "Member"}</p>
        <p className="text-xs text-muted">{member.profiles?.email || "—"} · joined {formatDate(member.created_at)}</p>
      </div>
      <div className="flex items-center gap-2">
        {!demoMode && !isOwner ? (
          <form action={updateMemberRoleAction} className="flex items-center gap-1.5">
            <input type="hidden" name="userId" value={member.user_id} />
            <Select name="role" defaultValue={member.role} className="h-8 w-32 text-xs">
              {ROLES.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </Select>
            <button type="submit" className="rounded-lg px-2 py-1 text-xs text-clay hover:bg-paper-deep">Save</button>
          </form>
        ) : (
          <Badge tone="neutral">{member.role}</Badge>
        )}
        <Badge tone={member.status === "active" ? "sage" : "gold"}>{member.status}</Badge>
        {!demoMode && !isOwner ? (
          <form action={removeMemberAction}>
            <input type="hidden" name="userId" value={member.user_id} />
            <button type="submit" className="rounded-lg px-2 py-1 text-xs text-muted hover:bg-paper-deep hover:text-red-700">Remove</button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
