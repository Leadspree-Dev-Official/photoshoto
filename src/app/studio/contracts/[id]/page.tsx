import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getContracts } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { sendContractAction } from "../actions";

export default async function ContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { studio, demoMode } = await resolveStudio();
  const contracts = await getContracts(studio.id);
  const contract = contracts.find((c) => c.id === id);
  if (!contract) notFound();
  const shareUrl = contract.publicToken ? `${process.env.NEXT_PUBLIC_APP_URL || ""}/contract/${contract.publicToken}` : undefined;

  return (
    <div>
      <StudioPageHeader
        eyebrow="Contract"
        title={contract.title}
        description={`${contract.clientName}${contract.clientEmail ? ` · ${contract.clientEmail}` : ""}`}
        badge={{ label: contract.status, tone: contract.status === "signed" ? "sage" : "gold" }}
        actions={<Link href="/studio/contracts" className={buttonStyles({ variant: "ghost", size: "sm" })}><ArrowLeft className="h-4 w-4" /> Contracts</Link>}
      />
      <div className="grid gap-6 px-6 py-8 lg:grid-cols-[1.4fr_1fr] md:px-10">
        <Card>
          <CardHeader><CardTitle>Agreement</CardTitle></CardHeader>
          <CardBody className="space-y-4 text-sm">
            <p className="text-muted">Created {formatDate(contract.createdAt)}{contract.signedAt ? ` · Signed ${formatDate(contract.signedAt)} by ${contract.signerName || "client"}` : ""}</p>
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink-soft">{contract.body}</pre>
          </CardBody>
        </Card>
        <Card>
          <CardHeader><CardTitle>Share / signing</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            {demoMode ? <p className="text-xs text-[#6d4f1d]">Demo mode — connect Supabase to send.</p> : null}
            <form action={sendContractAction}>
              <input type="hidden" name="contractId" value={contract.id} />
              <Button type="submit" variant="clay" size="sm"><Send className="h-4 w-4" /> {contract.publicToken ? "Refresh share link" : "Mark sent / generate link"}</Button>
            </form>
            {shareUrl ? <a href={shareUrl} target="_blank" rel="noreferrer" className="block break-all text-xs text-clay link-underline">{shareUrl}</a> : <p className="text-xs text-muted">No share link yet.</p>}
            {contract.documentHash ? <p className="text-xs text-muted">Signed hash: <span className="break-all font-mono">{contract.documentHash}</span></p> : null}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
