import { resolveStudio } from "@/lib/studio-context";
import { CURRENT_STUDIO } from "@/lib/demo";
import { getPackages } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { PackageForm } from "@/components/studio/package-form";
import { PackageCard } from "@/components/studio/package-card";

export default async function PackagesPage() {
  const { studio, demoMode } = await resolveStudio();
  const packages = demoMode ? CURRENT_STUDIO.packages : await getPackages(studio.id);

  return (
    <div>
      <StudioPageHeader
        eyebrow="What you sell"
        title="Packages"
        description="Collections couples see on the marketplace and your website."
        badge={{ label: `${packages.length} packages`, tone: "neutral" }}
      />

      <div className="space-y-6 px-6 py-8 md:px-10">
        <PackageForm demoMode={demoMode} />

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg} demoMode={demoMode} />
          ))}

          {!packages.length ? (
            <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted md:col-span-2 xl:col-span-3">
              No packages yet. Add your first package — it will sync to the marketplace and your website.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
