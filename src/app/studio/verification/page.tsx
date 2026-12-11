import { resolveStudio } from "@/lib/studio-context";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { VerificationForm } from "@/components/studio/verification-form";
import { Check, Clock3, ShieldCheck } from "lucide-react";

export default async function VerificationPage() {
  const { studio, demoMode } = await resolveStudio();
  const submitted = studio.verification === "pending" || studio.verification === "verified";
  const steps = [
    { label: "Profile complete", done: Boolean(studio.name && studio.city && studio.email) },
    { label: "Portfolio added", done: true },
    { label: "Verification submitted", done: submitted },
    { label: "Approved", done: studio.verification === "verified" },
  ];

  return (
    <div>
      <StudioPageHeader
        eyebrow="Trust"
        title="Verification"
        description="Verified studios rank higher and convert more inquiries. Submit proof of identity, GST or published work."
        badge={{ label: studio.verification, tone: studio.verification === "verified" ? "sage" : "gold" }}
      />
      <div className="grid gap-6 px-6 py-8 lg:grid-cols-[1.2fr_1fr] md:px-10">
        <VerificationForm demoMode={demoMode} disabled={submitted} />
        <Card>
          <CardHeader><CardTitle>Status</CardTitle></CardHeader>
          <CardBody className="space-y-4">
            {steps.map((step) => (
              <div key={step.label} className="flex items-center justify-between gap-3">
                <span className="text-sm text-ink-soft">{step.label}</span>
                {step.done ? <Badge tone="sage"><Check className="mr-1 h-3 w-3" /> done</Badge> : <Badge tone="neutral"><Clock3 className="mr-1 h-3 w-3" /> pending</Badge>}
              </div>
            ))}
            <div className="rounded-xl bg-paper-deep/60 p-4 text-xs leading-relaxed text-muted">
              <p className="flex items-center gap-2 font-semibold uppercase tracking-[0.14em] text-clay"><ShieldCheck className="h-3.5 w-3.5" /> What we check</p>
              <p className="mt-2">Identity, business registration (GSTIN), at least 6 published portfolio images, and a working contact email/phone.</p>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
