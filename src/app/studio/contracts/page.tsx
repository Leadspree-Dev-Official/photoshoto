import Link from "next/link";
import { Plus } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getContracts } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

const tone: Record<string, "sage" | "gold" | "danger" | "neutral"> = {
  signed: "sage", sent: "gold", draft: "neutral", declined: "danger", void: "neutral",
};

export default async function ContractsPage() {
  const { studio } = await resolveStudio();
  const contracts = await getContracts(studio.id);

  return (
    <div>
      <StudioPageHeader
        eyebrow="Contracts"
        title="Contracts"
        description="Send agreements for signature and keep the audit trail."
        actions={
          <Link href="/studio/contracts/new" className={buttonStyles({ variant: "primary" })}>
            <Plus className="h-4 w-4" /> New contract
          </Link>
        }
      />
      <div className="space-y-3 px-6 py-8 md:px-10">
        {contracts.map((c) => (
          <Link key={c.id} href={`/studio/contracts/${c.id}`} className="block">
            <Card className="transition hover:border-clay/50">
              <CardBody className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-xl">{c.title}</p>
                    <Badge tone={tone[c.status] ?? "neutral"}>{c.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">{c.clientName} · created {formatDate(c.createdAt)}{c.signedAt ? ` · signed ${formatDate(c.signedAt)}` : ""}</p>
                </div>
              </CardBody>
            </Card>
          </Link>
        ))}
        {!contracts.length ? (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">
            No contracts yet. Create one and send a signing link.
          </div>
        ) : null}
      </div>
    </div>
  );
}
