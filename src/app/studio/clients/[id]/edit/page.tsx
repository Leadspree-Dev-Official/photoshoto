import { notFound } from "next/navigation";
import { resolveStudio } from "@/lib/studio-context";
import { getClient } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { ClientForm } from "@/components/studio/client-form";

export default async function EditClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { studio, demoMode } = await resolveStudio();
  const client = await getClient(studio.id, id);

  if (!client) notFound();

  return (
    <div>
      <StudioPageHeader
        eyebrow="Edit client"
        title={client.name}
        description="Keep contact and billing details current — they flow into every document."
      />
      <div className="mx-auto max-w-3xl px-6 py-8 md:px-10">
        <ClientForm mode="edit" client={client} demoMode={demoMode} />
      </div>
    </div>
  );
}
