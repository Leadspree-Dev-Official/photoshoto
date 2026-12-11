import { resolveStudio } from "@/lib/studio-context";
import { getClients, getPackages } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { ProjectForm } from "@/components/studio/project-form";

export default async function NewProjectPage() {
  const { studio, demoMode } = await resolveStudio();
  const [clients, packages] = await Promise.all([
    getClients(studio.id),
    getPackages(studio.id),
  ]);

  return (
    <div>
      <StudioPageHeader
        eyebrow="New project"
        title="Create a project"
        description="Book a shoot manually or track one from a consultation — the calendar is held the moment you save."
      />
      <div className="mx-auto max-w-3xl px-6 py-8 md:px-10">
        <ProjectForm
          mode="create"
          clients={clients.map((client) => ({ id: client.id, name: client.name }))}
          packages={packages}
          demoMode={demoMode}
        />
      </div>
    </div>
  );
}
