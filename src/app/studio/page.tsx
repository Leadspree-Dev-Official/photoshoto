import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  MessageSquare,
  Plus,
  Sparkles,
} from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import {
  demoNotifications,
  getInquiries,
  getInvoices,
  getProjects,
} from "@/lib/studio-data";
import { MetricCard } from "@/components/studio/metric-card";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Stars } from "@/components/ui/stars";
import { buttonStyles } from "@/components/ui/button";
import { formatCurrency, formatDate, daysUntil } from "@/lib/utils";
import type { ProjectStatus } from "@/lib/types";

const PIPELINE: { status: ProjectStatus; label: string }[] = [
  { status: "inquiry", label: "Inquiry" },
  { status: "consultation", label: "Consult" },
  { status: "proposal", label: "Proposal" },
  { status: "booked", label: "Booked" },
  { status: "pre_shoot", label: "Pre-shoot" },
  { status: "shoot_day", label: "Shoot day" },
  { status: "editing", label: "Editing" },
  { status: "delivery", label: "Delivery" },
];

const INQUIRY_TONE: Record<string, "clay" | "gold" | "sage" | "neutral"> = {
  new: "clay",
  contacted: "gold",
  consult_scheduled: "gold",
  proposal_sent: "gold",
  won: "sage",
  lost: "neutral",
  archived: "neutral",
};

export default async function StudioDashboardPage() {
  const { studio } = await resolveStudio();
  const [inquiries, projects, invoices] = await Promise.all([
    getInquiries(studio.id),
    getProjects(studio.id),
    getInvoices(studio.id),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const newInquiries = inquiries.filter((inquiry) => inquiry.status === "new");
  const upcoming = projects
    .filter(
      (project) =>
        project.eventDate >= today &&
        project.status !== "completed" &&
        project.status !== "cancelled",
    )
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
    .slice(0, 3);

  const outstanding = invoices.reduce(
    (sum, invoice) => sum + invoice.balanceDue,
    0,
  );
  const collected = invoices.reduce(
    (sum, invoice) => sum + invoice.amountPaid,
    0,
  );
  const pipelineValue = projects
    .filter((project) => project.status !== "cancelled")
    .reduce((sum, project) => sum + project.totalValue, 0);

  const nextMilestones = invoices
    .flatMap((invoice) =>
      invoice.milestones
        .filter((milestone) => milestone.status !== "paid")
        .map((milestone) => ({
          ...milestone,
          invoiceNumber: invoice.number,
          clientName: invoice.clientName,
          invoiceId: invoice.id,
        })),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 3);

  const pipelineCounts = PIPELINE.map((stage) => ({
    ...stage,
    count: projects.filter((project) => project.status === stage.status).length,
  }));

  const thisMonth = today.slice(0, 7);
  const collectedThisMonth = invoices
    .flatMap((invoice) =>
      invoice.milestones
        .filter((m) => m.status === "paid" && (m.paidAt || "").startsWith(thisMonth))
        .map((m) => m.amount),
    )
    .reduce((sum, amount) => sum + amount, 0);
  const activeProjects = projects.filter((p) => p.status !== "cancelled" && !p.archivedAt);
  const bookedCount = activeProjects.filter((p) => ["booked", "pre_shoot", "shoot_day", "editing", "delivery", "completed"].includes(p.status)).length;
  const profileChecks = [
    Boolean(studio.name),
    Boolean(studio.bio || studio.tagline),
    Boolean(studio.city),
    Boolean(studio.email || studio.phone),
    (studio.genres?.length ?? 0) > 0,
    (studio.service_areas?.length ?? 0) > 0,
    studio.verification === "verified",
  ];
  const profileCompleteness = Math.round((profileChecks.filter(Boolean).length / profileChecks.length) * 100);

  const notifications = (() => {
    const items = [
      ...inquiries.slice(0, 3).map((inq) => ({
        id: `inq-${inq.id}`,
        title: `New inquiry from ${inq.name}`,
        body: `${inq.genre.replace("_", " ")}${inq.eventCity ? ` · ${inq.eventCity}` : ""}${inq.eventDate ? ` · ${formatDate(inq.eventDate)}` : ""}`,
        type: "inquiry" as const,
        createdAt: inq.createdAt,
        read: inq.status !== "new",
        href: `/studio/inquiries/${inq.id}`,
      })),
      ...invoices.slice(0, 2).map((inv) => ({
        id: `inv-${inv.id}`,
        title: `Invoice ${inv.number}`,
        body: `${inv.clientName} · ${formatCurrency(inv.balanceDue)} outstanding`,
        type: "payment" as const,
        createdAt: inv.createdAt,
        read: inv.balanceDue <= 0,
        href: `/studio/billing/${inv.id}`,
      })),
      ...projects.slice(0, 2).map((p) => ({
        id: `prj-${p.id}`,
        title: p.title,
        body: `${p.status.replace("_", " ")}${p.nextAction ? ` · ${p.nextAction}` : ""}`,
        type: "delivery" as const,
        createdAt: p.createdAt,
        read: p.status === "completed",
        href: `/studio/projects/${p.id}`,
      })),
    ]
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 5);
    return items.length ? items : demoNotifications();
  })();

  return (
    <div>
      <StudioPageHeader
        badge={{ label: `${studio.plan_code.replace("_", " ")} plan`, tone: "ink" }}
        eyebrow="Studio dashboard"
        title={`Good morning, ${studio.owner_name?.split(" ")[0] || "there"}.`}
        description="Here is what needs your attention today — inquiries, upcoming shoots and money still to collect."
        actions={
          <>
            <Link
              href="/studio/inquiries"
              className={buttonStyles({ variant: "secondary", size: "md" })}
            >
              <MessageSquare className="h-4 w-4" />
              {newInquiries.length} new inquiries
            </Link>
            <Link
              href="/studio/billing"
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              <Plus className="h-4 w-4" />
              New invoice
            </Link>
          </>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {studio.verification !== "verified" ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-[#f9f0de] px-5 py-4 text-sm text-[#6d4f1d]">
            <p>
              <strong>Finish verification</strong> to turn on the verified badge
              and rank higher in marketplace search.
            </p>
            <Link href="/studio/settings" className="link-underline font-medium">
              Complete profile
            </Link>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Pipeline value"
            value={formatCurrency(pipelineValue, "INR", true)}
            change={`${activeProjects.length} active projects`}
            tone="neutral"
            hint="across active projects"
          />
          <MetricCard
            label="Collected"
            value={formatCurrency(collected, "INR", true)}
            change={collectedThisMonth > 0 ? `${formatCurrency(collectedThisMonth, "INR", true)} this month` : "No payments this month"}
            tone={collectedThisMonth > 0 ? "up" : "neutral"}
            hint="from invoices"
          />
          <MetricCard
            label="Outstanding"
            value={formatCurrency(outstanding, "INR", true)}
            change={`${invoices.filter((invoice) => invoice.balanceDue > 0).length} invoices`}
            tone={outstanding > 0 ? "down" : "up"}
            hint="to collect"
          />
          <MetricCard
            label="New inquiries"
            value={String(newInquiries.length)}
            change={`${bookedCount} booked / completed`}
            tone="neutral"
            hint="needs response"
          />
        </div>

        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Booking pipeline</CardTitle>
              <p className="mt-1 text-xs text-muted">
                Every shoot from first inquiry to final delivery.
              </p>
            </div>
            <Link
              href="/studio/projects"
              className="text-xs font-medium text-clay link-underline"
            >
              Open projects
            </Link>
          </CardHeader>
          <CardBody>
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-4 xl:grid-cols-8">
              {pipelineCounts.map((stage) => (
                <div key={stage.status} className="space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[0.65rem] font-semibold uppercase tracking-[0.13em] text-muted">
                      {stage.label}
                    </span>
                    <span className="font-display text-xl">{stage.count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-paper-deep">
                    <div
                      className="h-full rounded-full bg-clay"
                      style={{
                        width: `${Math.min(100, stage.count * 24 + (stage.count ? 8 : 0))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div>
                <CardTitle>Upcoming shoots</CardTitle>
                <p className="mt-1 text-xs text-muted">
                  The next three dates on the calendar.
                </p>
              </div>
              <CalendarDays className="h-4 w-4 text-muted" />
            </CardHeader>
            <CardBody className="space-y-4">
              {upcoming.length ? (
                upcoming.map((project) => (
                  <Link
                    key={project.id}
                    href={`/studio/projects/${project.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white/60 p-4 transition hover:border-clay/50"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink text-paper">
                        <span className="font-display text-lg leading-none">
                          {new Date(project.eventDate).getDate()}
                        </span>
                        <span className="text-[0.55rem] uppercase tracking-wider">
                          {new Date(project.eventDate).toLocaleString("en-IN", {
                            month: "short",
                          })}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {project.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                          <MapPin className="h-3 w-3" />
                          {project.venue}, {project.city}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone="neutral">
                        {project.status.replace("_", " ")}
                      </Badge>
                      <span className="text-xs text-muted">
                        in {daysUntil(project.eventDate)} days
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted" />
                    </div>
                  </Link>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
                  No shoots booked yet. Publish your listing and share your
                  website to bring inquiries in.
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <div>
                <CardTitle>Money to collect</CardTitle>
                <p className="mt-1 text-xs text-muted">
                  The next milestone payments due.
                </p>
              </div>
              <Link
                href="/studio/billing"
                className="text-xs font-medium text-clay link-underline"
              >
                Billing
              </Link>
            </CardHeader>
            <CardBody className="space-y-3">
              {nextMilestones.length ? (
                nextMilestones.map((milestone) => (
                  <div
                    key={milestone.id}
                    className="rounded-xl border border-line bg-white/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium">{milestone.name}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {milestone.clientName} · {milestone.invoiceNumber}
                        </p>
                      </div>
                      <p className="font-display text-xl">
                        {formatCurrency(milestone.amount)}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1 text-muted">
                        <Clock3 className="h-3 w-3" />
                        due {formatDate(milestone.dueDate)}
                      </span>
                      <Badge
                        tone={
                          milestone.dueDate < today ? "danger" : "gold"
                        }
                      >
                        {milestone.dueDate < today ? "overdue" : "upcoming"}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-sage/30 bg-sage-soft p-4 text-sm text-sage">
                  <CheckCircle2 className="mb-2 h-4 w-4" />
                  Every invoice is paid. Enjoy the quiet.
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div>
                <CardTitle>Recent inquiries</CardTitle>
                <p className="mt-1 text-xs text-muted">
                  Respond within 24 hours to keep your response score high.
                </p>
              </div>
              <Link
                href="/studio/inquiries"
                className="text-xs font-medium text-clay link-underline"
              >
                View all
              </Link>
            </CardHeader>
            <CardBody className="divide-y divide-line p-0">
              {inquiries.slice(0, 4).map((inquiry) => (
                <Link
                  key={inquiry.id}
                  href={`/studio/inquiries/${inquiry.id}`}
                  className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-paper/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{inquiry.name}</p>
                    <p className="truncate text-xs text-muted">
                      {inquiry.genre} · {inquiry.eventCity} ·{" "}
                      {formatDate(inquiry.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {inquiry.budgetMax ? (
                      <span className="hidden text-xs text-muted sm:inline">
                        up to {formatCurrency(inquiry.budgetMax, "INR", true)}
                      </span>
                    ) : null}
                    <Badge tone={INQUIRY_TONE[inquiry.status] ?? "neutral"}>
                      {inquiry.status.replace("_", " ")}
                    </Badge>
                  </div>
                </Link>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Studio pulse</CardTitle>
              <p className="mt-1 text-xs text-muted">
                How your public listing is doing.
              </p>
            </CardHeader>
            <CardBody className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Marketplace rating</span>
                <Stars
                  rating={Number(studio.rating_avg)}
                  count={studio.rating_count}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Profile completeness</span>
                <span className="text-sm font-medium">{profileCompleteness}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-paper-deep">
                <div className="h-full rounded-full bg-sage" style={{ width: `${profileCompleteness}%` }} />
              </div>
              <div className="rounded-xl bg-paper-deep/70 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-clay">
                  <Sparkles className="h-3.5 w-3.5" />
                  Next best action
                </p>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Add two more portfolio collections. Listings with three or
                  more collections get 2.4× more inquiries.
                </p>
                <Link
                  href="/studio/portfolio"
                  className="mt-3 inline-flex text-xs font-medium text-clay link-underline"
                >
                  Improve portfolio
                </Link>
              </div>
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Latest activity</CardTitle>
          </CardHeader>
          <CardBody className="space-y-4">
            {notifications.map((notification) => (
              <div key={notification.id} className="flex gap-3">
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    notification.read ? "bg-line" : "bg-clay"
                  }`}
                />
                <div>
                  <p className="text-sm font-medium">{notification.title}</p>
                  <p className="text-xs text-muted">{notification.body}</p>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
