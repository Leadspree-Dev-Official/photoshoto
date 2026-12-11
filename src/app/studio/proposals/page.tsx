import Link from "next/link";
import { Plus } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getProposals } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";

const tone: Record<string, "sage" | "gold" | "danger" | "neutral"> = {
  accepted: "sage", sent: "gold", draft: "neutral", declined: "danger", expired: "neutral",
};

export default async function ProposalsPage() {
  const { studio } = await resolveStudio();
  const proposals = await getProposals(studio.id);

  return (
    <div>
      <StudioPageHeader
        eyebrow="Proposals"
        title="Proposals"
        description="Send a clear scope and price before the contract."
        actions={
          <Link href="/studio/proposals/new" className={buttonStyles({ variant: "primary" })}>
            <Plus className="h-4 w-4" /> New proposal
          </Link>
        }
      />
      <div className="space-y-3 px-6 py-8 md:px-10">
        {proposals.map((p) => (
          <Link key={p.id} href={`/studio/proposals/${p.id}`} className="block">
            <Card className="transition hover:border-clay/50">
              <CardBody className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-xl">{p.title}</p>
                    <Badge tone={tone[p.status] ?? "neutral"}>{p.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">{p.clientName} · issued {formatDate(p.issueDate)}{p.validUntil ? ` · valid until ${formatDate(p.validUntil)}` : ""}</p>
                </div>
                <p className="font-display text-2xl">{formatCurrency(p.totalAmount, p.currency)}</p>
              </CardBody>
            </Card>
          </Link>
        ))}
        {!proposals.length ? (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">
            No proposals yet. Create one to send scope and pricing before booking.
          </div>
        ) : null}
      </div>
    </div>
  );
}
