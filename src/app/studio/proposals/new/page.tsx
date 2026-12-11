import { resolveStudio } from "@/lib/studio-context";
import { getClients, getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { ProposalForm } from "@/components/studio/proposal-form";

export default async function NewProposalPage() {
  const { studio, demoMode } = await resolveStudio();
  const [clients, projects] = await Promise.all([getClients(studio.id), getProjects(studio.id)]);
  return (
    <div>
      <StudioPageHeader eyebrow="Proposals" title="New proposal" description="Outline scope, price and validity, then send a share link." />
      <div className="px-6 py-8 md:px-10">
        <ProposalForm demoMode={demoMode} clients={clients} projects={projects} />
      </div>
    </div>
  );
}
