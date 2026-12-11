import { resolveStudio } from "@/lib/studio-context";
import { getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { GalleryForm } from "@/components/studio/gallery-form";

export default async function NewGalleryPage() {
  const { studio, demoMode } = await resolveStudio();
  const projects = await getProjects(studio.id);
  return (
    <div>
      <StudioPageHeader eyebrow="Delivery" title="New gallery" description="Create the private delivery gallery, then add images." />
      <div className="px-6 py-8 md:px-10">
        <GalleryForm demoMode={demoMode} projects={projects} />
      </div>
    </div>
  );
}
