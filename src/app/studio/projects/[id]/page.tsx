import { notFound } from "next/navigation";
import Link from "next/link";
import {
  Archive,
  CalendarDays,
  MapPin,
  Pencil,
  Phone,
  Mail,
  UserRound,
} from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getInvoices, getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { archiveProjectAction, requestReviewAction, updateProjectStatusAction } from "../actions";
import { formatCurrency, formatDate, daysUntil } from "@/lib/utils";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { studio } = await resolveStudio();
  const [projects, invoices] = await Promise.all([
    getProjects(studio.id),
    getInvoices(studio.id),
  ]);

  const project = projects.find((item) => item.id === id);
  if (!project) notFound();

  const projectInvoices = invoices.filter(
    (invoice) => invoice.projectId === project.id || invoice.projectId === project.title,
  );
  const nextMilestone = projectInvoices
    .flatMap((invoice) =>
      invoice.milestones.filter((milestone) => milestone.status !== "paid"),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  return (
    <div>
      <StudioPageHeader
        eyebrow={`${project.genre} project`}
        title={project.title}
        description={`${project.clientName} · ${project.packageName}`}
        badge={{ label: project.status.replace("_", " "), tone: "clay" }}
        actions={
          <>
            <Link
              href="/studio/projects"
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              Projects
            </Link>
            <Link
              href={`/studio/projects/${project.id}/edit`}
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              <Pencil className="h-4 w-4" />
              Edit
            </Link>
            <form action={archiveProjectAction}>
              <input type="hidden" name="projectId" value={project.id} />
              <Button type="submit" variant="ghost" size="sm">
                <Archive className="h-4 w-4" />
                Archive
              </Button>
            </form>
          </>
        }
      />

      <div className="grid gap-6 px-6 py-8 lg:grid-cols-[1.4fr_1fr] md:px-10">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Shoot details</CardTitle>
            </CardHeader>
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-paper-deep/60 p-4">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                  Event date
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm">
                  <CalendarDays className="h-3.5 w-3.5 text-clay" />
                  {formatDate(project.eventDate)}
                  {project.eventDate ? ` · in ${daysUntil(project.eventDate)} days` : ""}
                </p>
              </div>
              <div className="rounded-xl bg-paper-deep/60 p-4">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                  Venue
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm">
                  <MapPin className="h-3.5 w-3.5 text-clay" />
                  {project.venue}, {project.city}
                </p>
              </div>
              {project.deliveryDue ? (
                <div className="rounded-xl bg-paper-deep/60 p-4">
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                    Delivery due
                  </p>
                  <p className="mt-1 text-sm">{formatDate(project.deliveryDue)}</p>
                </div>
              ) : null}
              {project.nextAction ? (
                <div className="rounded-xl bg-paper-deep/60 p-4">
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                    Next action
                  </p>
                  <p className="mt-1 text-sm">{project.nextAction}</p>
                </div>
              ) : null}
              {project.notes ? (
                <div className="rounded-xl bg-paper-deep/60 p-4 sm:col-span-2">
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                    Brief
                  </p>
                  <p className="mt-1 text-sm leading-relaxed">{project.notes}</p>
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <div>
                <CardTitle>Pipeline</CardTitle>
                <p className="mt-1 text-xs text-muted">
                  Status changes update the calendar — booked dates block, cancellations release.
                </p>
              </div>
            </CardHeader>
            <CardBody>
              <form action={updateProjectStatusAction} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="projectId" value={project.id} />
                <Field label="Status" className="min-w-48 flex-1">
                  <Select name="status" defaultValue={project.status}>
                    {[
                      "inquiry",
                      "consultation",
                      "proposal",
                      "booked",
                      "pre_shoot",
                      "shoot_day",
                      "editing",
                      "delivery",
                      "completed",
                      "cancelled",
                    ].map((status) => (
                      <option key={status} value={status}>
                        {status.replace("_", " ")}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Button type="submit">Update status</Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Billing</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3">
              {projectInvoices.length ? (
                projectInvoices.map((invoice) => (
                  <div
                    key={invoice.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white/60 p-4"
                  >
                    <div>
                      <p className="text-sm font-medium">{invoice.number}</p>
                      <p className="text-xs text-muted">
                        issued {formatDate(invoice.issueDate)} · due{" "}
                        {formatDate(invoice.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <Badge
                        tone={invoice.status === "paid" ? "sage" : "gold"}
                      >
                        {invoice.status.replace("_", " ")}
                      </Badge>
                      <div className="text-right">
                        <p className="font-display text-lg">
                          {formatCurrency(invoice.totalAmount)}
                        </p>
                        <p className="text-xs text-muted">
                          {formatCurrency(invoice.balanceDue)} outstanding
                        </p>
                      </div>
                    </div>
                    {invoice.milestones.length ? (
                      <div className="w-full border-t border-line pt-3">
                        <div className="flex flex-wrap gap-2">
                          {invoice.milestones.map((milestone) => (
                            <span
                              key={milestone.id}
                              className={`rounded-full border px-3 py-1 text-xs ${
                                milestone.status === "paid"
                                  ? "border-sage/40 bg-sage-soft text-sage"
                                  : "border-line bg-white text-ink-soft"
                              }`}
                            >
                              {milestone.name} · {formatCurrency(milestone.amount)}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
                  No invoice yet. Create one from Billing with a milestone schedule.
                </p>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Client</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3 text-sm">
              <p className="flex items-center gap-2">
                <UserRound className="h-4 w-4 text-clay" />
                {project.clientId ? (
                  <Link
                    href={`/studio/clients/${project.clientId}`}
                    className="link-underline"
                  >
                    {project.clientName}
                  </Link>
                ) : (
                  project.clientName
                )}
              </p>
              <p className="flex items-center gap-2 text-ink-soft">
                <Mail className="h-4 w-4 text-clay" />
                {project.clientEmail}
              </p>
              <p className="flex items-center gap-2 text-ink-soft">
                <Phone className="h-4 w-4 text-clay" />
                {project.clientPhone}
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Reviews</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3">
              {project.reviewToken ? (
                <>
                  <p className="text-sm text-muted">Share this link with the couple to collect a verified review:</p>
                  <p className="break-all rounded-xl bg-paper-deep/50 px-3 py-2 text-xs text-clay">
                    {`${process.env.NEXT_PUBLIC_APP_URL || ""}/review/${project.reviewToken}`}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted">No review link yet. Generate one once the shoot is delivered.</p>
              )}
              <form action={requestReviewAction}>
                <input type="hidden" name="projectId" value={project.id} />
                <Button type="submit" variant="secondary" size="sm">
                  {project.reviewToken ? "Refresh review link" : "Request a review"}
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Money</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Project value</span>
                <span className="font-display text-xl">
                  {formatCurrency(project.totalValue)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Received</span>
                <span className="text-sm font-medium text-sage">
                  {formatCurrency(project.amountPaid)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-paper-deep">
                <div
                  className="h-full rounded-full bg-sage"
                  style={{
                    width: `${Math.min(100, (project.amountPaid / Math.max(1, project.totalValue)) * 100)}%`,
                  }}
                />
              </div>
              {nextMilestone ? (
                <div className="rounded-xl bg-paper-deep/60 p-4 text-sm">
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                    Next payment
                  </p>
                  <p className="mt-1 flex items-center justify-between">
                    <span>{nextMilestone.name}</span>
                    <span className="font-display text-lg">
                      {formatCurrency(nextMilestone.amount)}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    due {formatDate(nextMilestone.dueDate)}
                  </p>
                </div>
              ) : null}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
