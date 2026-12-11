import { notFound } from "next/navigation";
import { resolveStudio } from "@/lib/studio-context";
import { getClients, getProject, getPackages } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { ProjectForm } from "@/components/studio/project-form";

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { studio, demoMode } = await resolveStudio();
  const project = await getProject(studio.id, id);
  if (!project) notFound();

  const [clients, packages] = await Promise.all([
    getClients(studio.id),
    getPackages(studio.id),
  ]);

  return (
    <div>
      <StudioPageHeader
        eyebrow="Edit project"
        title={project.title}
        description="Dates, value and status stay in sync with the calendar and billing."
      />
      <div className="mx-auto max-w-3xl px-6 py-8 md:px-10">
        <ProjectForm
          mode="edit"
          project={project}
          clients={clients.map((client) => ({ id: client.id, name: client.name }))}
          packages={packages}
          demoMode={demoMode}
        />
      </div>
    </div>
  );
}
