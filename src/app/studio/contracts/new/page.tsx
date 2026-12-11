import { resolveStudio } from "@/lib/studio-context";
import { getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { ContractForm } from "@/components/studio/contract-form";

export default async function NewContractPage() {
  const { studio, demoMode } = await resolveStudio();
  const projects = await getProjects(studio.id);
  return (
    <div>
      <StudioPageHeader eyebrow="Contracts" title="New contract" description="Write the agreement, then generate a signing link." />
      <div className="px-6 py-8 md:px-10">
        <ContractForm demoMode={demoMode} projects={projects} />
      </div>
    </div>
  );
}
