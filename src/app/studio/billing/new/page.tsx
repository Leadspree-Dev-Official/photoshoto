import { resolveStudio } from "@/lib/studio-context";
import { getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { NewInvoiceForm } from "@/components/studio/new-invoice-form";

export default async function NewInvoicePage() {
  const { studio, demoMode } = await resolveStudio();
  const projects = await getProjects(studio.id);

  const usable = projects
    .filter(
      (project) =>
        project.status !== "completed" &&
        project.status !== "cancelled" &&
        !project.archivedAt,
    )
    .map((project) => ({
      id: project.id,
      title: project.title,
      clientName: project.clientName,
      totalValue: project.totalValue,
      eventDate: project.eventDate,
      deliveryDue: project.deliveryDue,
    }));

  return (
    <div>
      <StudioPageHeader
        eyebrow="New invoice"
        title="Create an invoice"
        description="Pick a project, set the amount, then build a photography milestone schedule."
      />
      <div className="px-6 py-8 md:px-10">
        <NewInvoiceForm projects={usable} demoMode={demoMode} />
      </div>
    </div>
  );
}
