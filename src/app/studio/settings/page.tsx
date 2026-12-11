import { resolveStudio } from "@/lib/studio-context";
import { PLANS } from "@/lib/demo";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Check } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { SettingsForm } from "@/components/studio/settings-form";

export default async function SettingsPage() {
  const { studio, demoMode } = await resolveStudio();

  const details: { label: string; value: string }[] = [
    { label: "Studio", value: studio.name },
    { label: "Owner", value: studio.owner_name || "—" },
    { label: "Email", value: studio.email || "—" },
    { label: "Phone", value: studio.phone || "—" },
    { label: "Base city", value: `${studio.city}, ${studio.state || studio.country}` },
    { label: "Genres", value: studio.genres.join(", ") || "—" },
    { label: "Service areas", value: studio.service_areas.join(", ") || "—" },
    { label: "Languages", value: studio.languages.join(", ") || "—" },
    { label: "Team size", value: String(studio.team_size) },
    {
      label: "Listing status",
      value: studio.status === "active" ? "Live on marketplace" : studio.status.replace("_", " "),
    },
  ];

  return (
    <div>
      <StudioPageHeader
        eyebrow="Studio settings"
        title="Settings"
        description="Your public profile, plan and business preferences."
        badge={{
          label: studio.verification === "verified" ? "verified" : studio.verification,
          tone: studio.verification === "verified" ? "sage" : "gold",
        }}
      />

      <div className="grid gap-6 px-6 py-8 lg:grid-cols-[1.3fr_1fr] md:px-10">
        <div className="space-y-6">
          <SettingsForm studio={studio} demoMode={demoMode} />
          <Card>
            <CardHeader>
              <CardTitle>Profile snapshot</CardTitle>
              <p className="mt-1 text-xs text-muted">
                This is what couples see on the marketplace.
              </p>
            </CardHeader>
            <CardBody className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {details.map((detail) => (
                <div key={detail.label}>
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                    {detail.label}
                  </p>
                  <p className="mt-1 text-sm">{detail.value}</p>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Your plan</CardTitle>
              <p className="mt-1 text-xs text-muted">
                Billing runs on the platform, separate from your client invoices.
              </p>
            </CardHeader>
            <CardBody>
              <div className="flex items-center justify-between rounded-xl bg-ink px-5 py-4 text-paper">
                <div>
                  <p className="font-display text-2xl">
                    {PLANS.find((plan) => plan.code === studio.plan_code)?.name ??
                      "Directory"}
                  </p>
                  <p className="text-xs text-paper/70">
                    {studio.plan_code === "free"
                      ? "No platform fee"
                      : `${formatCurrency(
                          PLANS.find((plan) => plan.code === studio.plan_code)
                            ?.priceMonthly ?? 0,
                        )} / month`}
                  </p>
                </div>
                <Badge tone="gold">{studio.plan_code}</Badge>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3 text-sm">
              <p className="text-muted">Control inquiry, payment, review and reminder alerts.</p>
              <a href="/studio/settings/notifications" className="inline-flex text-xs font-medium text-clay link-underline">Notification preferences</a>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Business details</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3 text-sm">
              <p className="flex items-center justify-between">
                <span className="text-muted">Currency</span>
                <span>{studio.currency}</span>
              </p>
              <p className="flex items-center justify-between">
                <span className="text-muted">Timezone</span>
                <span>Asia/Kolkata</span>
              </p>
              <p className="flex items-center justify-between">
                <span className="text-muted">Tax</span>
                <span>GST 18% · SAC 998381</span>
              </p>
              <p className="flex items-center justify-between">
                <span className="text-muted">Payment mode</span>
                <span>Direct to you (UPI / bank)</span>
              </p>
              {demoMode ? (
                <p className="rounded-xl border border-gold/40 bg-[#f9f0de] px-4 py-3 text-xs text-[#6d4f1d]">
                  Demo mode — connect Supabase to edit these settings.
                </p>
              ) : null}
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="px-6 pb-10 md:px-10">
        <h2 className="mb-4 font-display text-2xl">Plans</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PLANS.map((plan) => (
            <Card
              key={plan.code}
              className={cn(
                plan.popular && "border-clay/50 shadow-[0_0_0_1px_rgba(169,86,43,0.25)]",
                plan.code === studio.plan_code && "ring-1 ring-ink",
              )}
            >
              <CardBody className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="font-display text-2xl">{plan.name}</p>
                  {plan.popular ? <Badge tone="clay">Popular</Badge> : null}
                </div>
                <p className="text-xs leading-relaxed text-muted">{plan.blurb}</p>
                <p className="font-display text-3xl">
                  {plan.priceMonthly === 0 ? "Free" : formatCurrency(plan.priceMonthly)}
                  {plan.priceMonthly > 0 ? (
                    <span className="ml-1 text-xs font-sans text-muted">/mo</span>
                  ) : null}
                </p>
                <ul className="space-y-1.5 text-xs text-ink-soft">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3 w-3 shrink-0 text-sage" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
