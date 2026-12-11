"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { savePackageAction, type PackageState } from "@/app/studio/packages/actions";
import type { Package } from "@/lib/types";

export function PackageForm({ demoMode, pkg }: { demoMode: boolean; pkg?: Package }) {
  const [state, action, pending] = useActionState<PackageState, FormData>(savePackageAction, {});
  return (
    <Card>
      <CardHeader><CardTitle>{pkg ? "Edit package" : "Add package"}</CardTitle></CardHeader>
      <CardBody>
        <form action={action} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={pkg?.id || ""} />
          <Field label="Name"><Input name="name" required defaultValue={pkg?.name || ""} placeholder="Full day wedding" /></Field>
          <Field label="Genre">
            <Select name="genre" defaultValue={pkg?.genre || "wedding"}>
              {["wedding","portrait","commercial","event","newborn","fashion","real_estate","travel","product","documentary"].map((g) => <option key={g} value={g}>{g.replace("_"," ")}</option>)}
            </Select>
          </Field>
          <Field label="Base price (₹)"><Input name="basePrice" type="number" min={0} defaultValue={pkg?.price ?? 0} /></Field>
          <Field label="Duration (hours)"><Input name="durationHours" type="number" min={0} step="0.5" defaultValue={pkg?.durationHours ?? 0} /></Field>
          <Field label="Description" className="md:col-span-2"><Textarea name="description" defaultValue={pkg?.description || ""} /></Field>
          <Field label="Deliverables (comma separated)" className="md:col-span-2"><Input name="deliverables" defaultValue={(pkg?.deliverables || []).join(", ")} placeholder="200+ edited photos, Online gallery, 2 photographers" /></Field>
          <Field label="Add-ons (JSON: [{&quot;name&quot;,&quot;price&quot;,&quot;description&quot;}])" className="md:col-span-2">
            <Textarea name="addonsJson" defaultValue={JSON.stringify(pkg?.addons || [], null, 2)} placeholder='[{"name":"Drone coverage","price":15000,"description":"Aerial shots"}]' />
          </Field>
          <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="includesSecondShooter" defaultChecked={pkg?.includesSecondShooter} className="accent-[#a9562b]" /> Second shooter included</label>
          <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="travelIncluded" defaultChecked={pkg?.travelIncluded} className="accent-[#a9562b]" /> Travel included</label>
          <Field label="Status">
            <Select name="status" defaultValue="active"><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></Select>
          </Field>
          <div className="md:col-span-2 flex items-center gap-3">
            <Button type="submit" variant="clay" disabled={pending || demoMode}>{pending ? "Saving…" : pkg ? "Save package" : "Add package"}</Button>
            {demoMode ? <p className="text-xs text-muted">Connect Supabase to save.</p> : null}
            {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
            {state.message ? <p className="text-sm text-sage">{state.message}</p> : null}
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
