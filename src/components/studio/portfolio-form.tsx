"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { addPortfolioAssetAction, type PortfolioState } from "@/app/studio/portfolio/actions";

export function PortfolioForm({ demoMode }: { demoMode: boolean }) {
  const [state, action, pending] = useActionState<PortfolioState, FormData>(addPortfolioAssetAction, {});
  return (
    <Card>
      <CardHeader><CardTitle>Add image by URL</CardTitle><p className="mt-1 text-xs text-muted">Supabase storage uploads can be wired next; URL add works now and is backend-ready.</p></CardHeader>
      <CardBody>
        <form action={action} className="grid gap-4 md:grid-cols-2">
          <Field label="Image URL" className="md:col-span-2"><Input name="url" type="url" required placeholder="https://..." /></Field>
          <Field label="Alt text"><Input name="altText" placeholder="Bride and groom at sunset" /></Field>
          <Field label="Caption"><Input name="caption" placeholder="Optional caption" /></Field>
          <div className="md:col-span-2 flex items-center gap-3">
            <Button type="submit" variant="clay" disabled={pending || demoMode}>{pending ? "Adding…" : "Add image"}</Button>
            {demoMode ? <p className="text-xs text-muted">Connect Supabase to save.</p> : null}
            {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
            {state.message ? <p className="text-sm text-sage">{state.message}</p> : null}
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
