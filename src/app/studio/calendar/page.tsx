import { resolveStudio } from "@/lib/studio-context";
import { getInquiries, getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { CalendarDays } from "lucide-react";

export default async function CalendarPage() {
  const { studio } = await resolveStudio();
  const [projects, inquiries] = await Promise.all([
    getProjects(studio.id),
    getInquiries(studio.id),
  ]);

  const events = [
    ...projects
      .filter((project) => project.eventDate)
      .map((project) => ({
        date: project.eventDate,
        title: project.title,
        type: "shoot" as const,
        detail: `${project.packageName || project.genre} · ${project.city}`,
      })),
    ...inquiries
      .filter((inquiry) => inquiry.eventDate && inquiry.status === "consult_scheduled")
      .map((inquiry) => ({
        date: inquiry.eventDate as string,
        title: `Consult · ${inquiry.name}`,
        type: "consult" as const,
        detail: inquiry.eventCity || "",
      })),
    ...projects
      .filter((project) => project.deliveryDue)
      .map((project) => ({
        date: project.deliveryDue as string,
        title: `Delivery due · ${project.title}`,
        type: "delivery" as const,
        detail: project.city,
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div>
      <StudioPageHeader
        eyebrow="Dates and deadlines"
        title="Calendar"
        description="Shoot days, consultations and gallery delivery deadlines in one line of sight."
      />

      <div className="px-6 py-8 md:px-10">
        <Card>
          <CardBody className="space-y-3">
            {events.map((event) => {
              const past = event.date < today;
              return (
                <div
                  key={`${event.type}-${event.date}-${event.title}`}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                    past
                      ? "border-line bg-paper/60 opacity-70"
                      : "border-line bg-white/70"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-ink text-paper">
                      <CalendarDays className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{event.title}</p>
                      <p className="text-xs text-muted">
                        {formatDate(event.date)} · {event.detail}
                      </p>
                    </div>
                  </div>
                  <Badge
                    tone={
                      event.type === "shoot"
                        ? "clay"
                        : event.type === "consult"
                          ? "gold"
                          : "sage"
                    }
                  >
                    {event.type}
                    {past ? " · past" : ""}
                  </Badge>
                </div>
              );
            })}
            {!events.length ? (
              <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
                Nothing scheduled yet.
              </p>
            ) : null}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
