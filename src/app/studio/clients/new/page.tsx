import { resolveStudio } from "@/lib/studio-context";
import { StudioPageHeader } from "@/components/studio/page-header";
import { ClientForm } from "@/components/studio/client-form";

export default async function NewClientPage() {
  const { demoMode } = await resolveStudio();

  return (
    <div>
      <StudioPageHeader
        eyebrow="New client"
        title="Add a client"
        description="Create the record you will use for projects, proposals, invoices and galleries."
      />
      <div className="mx-auto max-w-3xl px-6 py-8 md:px-10">
        <ClientForm mode="create" demoMode={demoMode} />
      </div>
    </div>
  );
}
