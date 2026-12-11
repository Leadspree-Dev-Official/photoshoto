import Link from "next/link";
import { CalendarDays, MapPin, Plus } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { formatCurrency, formatDate, daysUntil } from "@/lib/utils";
import type { ProjectStatus } from "@/lib/types";

const STATUS_TONE: Record<ProjectStatus, "clay" | "gold" | "sage" | "neutral" | "danger"> = {
  inquiry: "neutral",
  consultation: "gold",
  proposal: "gold",
  booked: "clay",
  pre_shoot: "clay",
  shoot_day: "clay",
  editing: "gold",
  delivery: "sage",
  completed: "sage",
  cancelled: "danger",
};

export default async function ProjectsPage() {
  const { studio } = await resolveStudio();
  const projects = await getProjects(studio.id);

  return (
    <div>
      <StudioPageHeader
        eyebrow="Shoot pipeline"
        title="Projects"
        description="Every booked and prospective shoot, from consultation to delivered gallery."
        actions={
          <Link href="/studio/projects/new" className={buttonStyles({ variant: "primary" })}>
            <Plus className="h-4 w-4" />
            New project
          </Link>
        }
      />

      <div className="space-y-3 px-6 py-8 md:px-10">
        {projects.map((project) => {
          const upcoming = project.eventDate >= new Date().toISOString().slice(0, 10);
          return (
            <Link key={project.id} href={`/studio/projects/${project.id}`} className="block">
              <Card className="transition hover:border-clay/50">
                <CardBody className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={STATUS_TONE[project.status]}>
                        {project.status.replace("_", " ")}
                      </Badge>
                      <p className="text-sm font-medium">{project.title}</p>
                    </div>
                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        {formatDate(project.eventDate)}
                        {project.eventEndDate && project.eventEndDate !== project.eventDate
                          ? ` – ${formatDate(project.eventEndDate)}`
                          : ""}
                        {upcoming && project.eventDate
                          ? ` · in ${daysUntil(project.eventDate)} days`
                          : ""}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {project.venue}, {project.city}
                      </span>
                      <span>{project.packageName}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-6">
                    {project.nextAction ? (
                      <p className="max-w-52 text-xs text-muted">
                        Next: {project.nextAction}
                      </p>
                    ) : null}
                    <div className="text-right">
                      <p className="font-display text-xl">
                        {formatCurrency(project.totalValue)}
                      </p>
                      <p className="text-xs text-muted">
                        {formatCurrency(project.amountPaid)} received
                      </p>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </Link>
          );
        })}

        {!projects.length ? (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">
            No projects yet. Convert an inquiry to create your first project.
          </div>
        ) : null}
      </div>
    </div>
  );
}
