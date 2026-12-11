import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getProposals } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import { sendProposalAction } from "../actions";

export default async function ProposalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { studio, demoMode } = await resolveStudio();
  const proposals = await getProposals(studio.id);
  const proposal = proposals.find((p) => p.id === id);
  if (!proposal) notFound();
  const shareUrl = proposal.publicToken ? `${process.env.NEXT_PUBLIC_APP_URL || ""}/proposal/${proposal.publicToken}` : undefined;

  return (
    <div>
      <StudioPageHeader
        eyebrow="Proposal"
        title={proposal.title}
        description={`${proposal.clientName}${proposal.clientEmail ? ` · ${proposal.clientEmail}` : ""}`}
        badge={{ label: proposal.status, tone: proposal.status === "accepted" ? "sage" : "gold" }}
        actions={
          <Link href="/studio/proposals" className={buttonStyles({ variant: "ghost", size: "sm" })}><ArrowLeft className="h-4 w-4" /> Proposals</Link>
        }
      />
      <div className="grid gap-6 px-6 py-8 lg:grid-cols-[1.4fr_1fr] md:px-10">
        <Card>
          <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
          <CardBody className="space-y-4 text-sm">
            <p className="text-muted">Issued {formatDate(proposal.issueDate)}{proposal.validUntil ? ` · valid until ${formatDate(proposal.validUntil)}` : ""}</p>
            {proposal.summary ? <p className="whitespace-pre-wrap">{proposal.summary}</p> : <p className="text-muted">No summary added.</p>}
            <div className="border-t border-line pt-4 flex items-center justify-between">
              <span className="text-muted">Total</span>
              <span className="font-display text-2xl">{formatCurrency(proposal.totalAmount, proposal.currency)}</span>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader><CardTitle>Share</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            {demoMode ? <p className="text-xs text-[#6d4f1d]">Demo mode — connect Supabase to send.</p> : null}
            <form action={sendProposalAction}>
              <input type="hidden" name="proposalId" value={proposal.id} />
              <Button type="submit" variant="clay" size="sm"><Send className="h-4 w-4" /> {proposal.publicToken ? "Refresh share link" : "Mark sent / generate link"}</Button>
            </form>
            {shareUrl ? <a href={shareUrl} target="_blank" rel="noreferrer" className="block break-all text-xs text-clay link-underline">{shareUrl}</a> : <p className="text-xs text-muted">No share link yet.</p>}
            <p className="text-xs text-muted">Client can accept or decline from the public link.</p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
