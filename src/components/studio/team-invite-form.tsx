"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { inviteTeamMemberAction, type TeamState } from "@/app/studio/team/actions";

export function TeamInviteForm({ demoMode }: { demoMode: boolean }) {
  const [state, action, pending] = useActionState<TeamState, FormData>(inviteTeamMemberAction, {});
  return (
    <Card>
      <CardHeader><CardTitle>Invite member</CardTitle></CardHeader>
      <CardBody>
        <form action={action} className="space-y-4">
          <Field label="Email"><Input name="email" type="email" required placeholder="editor@studio.com" /></Field>
          <Field label="Role">
            <Select name="role" defaultValue="photographer">
              <option value="manager">Manager</option>
              <option value="photographer">Photographer</option>
              <option value="editor">Editor</option>
              <option value="assistant">Assistant</option>
              <option value="accountant">Accountant</option>
            </Select>
          </Field>
          {demoMode ? <p className="text-xs text-muted">Connect Supabase to create invites. Email delivery is backend-pending.</p> : null}
          {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
          {state.message ? <p className="text-sm text-sage">{state.message}</p> : null}
          <Button type="submit" variant="clay" disabled={pending || demoMode}>{pending ? "Inviting…" : "Create invite"}</Button>
        </form>
      </CardBody>
    </Card>
  );
}
