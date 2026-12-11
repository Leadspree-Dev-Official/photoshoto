"use client";

import { useState } from "react";
import { Check, Clock3, Pencil, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { Package } from "@/lib/types";
import { PackageForm } from "./package-form";
import { deletePackageAction } from "@/app/studio/packages/actions";

export function PackageCard({ pkg, demoMode }: { pkg: Package; demoMode: boolean }) {
  const [editing, setEditing] = useState(false);
  return (
    <Card className={pkg.popular ? "border-clay/50 shadow-[0_0_0_1px_rgba(169,86,43,0.25)]" : ""}>
      <CardBody className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-2xl leading-tight">{pkg.name}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.14em] text-muted">{pkg.genre}</p>
          </div>
          <div className="flex items-center gap-1">
            {pkg.popular ? <Badge tone="clay">Popular</Badge> : null}
            {!demoMode ? (
              <>
                <button type="button" onClick={() => setEditing((v) => !v)} className="rounded-lg p-2 text-muted hover:bg-paper-deep hover:text-ink" aria-label="Edit package">
                  <Pencil className="h-4 w-4" />
                </button>
                <form action={deletePackageAction}>
                  <input type="hidden" name="id" value={pkg.id} />
                  <button type="submit" className="rounded-lg p-2 text-muted hover:bg-paper-deep hover:text-red-700" aria-label="Delete package">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : null}
          </div>
        </div>
        <p className="text-sm leading-relaxed text-ink-soft">{pkg.description}</p>
        <p className="font-display text-3xl">
          {formatCurrency(pkg.price)}
          <span className="ml-2 text-xs font-sans font-medium uppercase tracking-wider text-muted">{pkg.currency}</span>
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3 w-3" />{pkg.durationHours}h coverage</span>
          <span className="inline-flex items-center gap-1.5"><Users className="h-3 w-3" />{pkg.includesSecondShooter ? "2 photographers" : "1 photographer"}</span>
          {pkg.travelIncluded ? <span className="inline-flex items-center gap-1.5 text-sage"><Check className="h-3 w-3" />Travel included</span> : null}
        </div>
        <ul className="space-y-1.5 border-t border-line pt-3 text-xs text-ink-soft">
          {pkg.deliverables.map((deliverable) => (
            <li key={deliverable} className="flex items-start gap-2"><Check className="mt-0.5 h-3 w-3 shrink-0 text-sage" />{deliverable}</li>
          ))}
        </ul>
        {pkg.addons?.length ? (
          <div className="border-t border-line pt-3">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">Add-ons</p>
            <ul className="mt-2 space-y-1.5 text-xs text-ink-soft">
              {pkg.addons.map((a) => (
                <li key={a.name} className="flex items-center justify-between gap-2"><span>{a.name}</span><span className="text-muted">{formatCurrency(a.price)}</span></li>
              ))}
            </ul>
          </div>
        ) : null}
        {editing ? <div className="border-t border-line pt-4"><PackageForm demoMode={demoMode} pkg={pkg} /></div> : null}
      </CardBody>
    </Card>
  );
}
