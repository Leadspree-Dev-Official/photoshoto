import { resolveStudio } from "@/lib/studio-context";
import { StudioSidebar } from "@/components/studio/studio-nav";

export default async function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { studio, demoMode } = await resolveStudio();

  return (
    <div className="flex min-h-screen">
      <StudioSidebar
        studioName={studio.name}
        studioSlug={studio.slug}
        plan={studio.plan_code.replace("_", " ")}
        verified={studio.verification === "verified"}
      />
      <main className="min-w-0 flex-1">
        {!demoMode ? null : (
          <div className="border-b border-line bg-[#f6ecd9] px-6 py-2.5 text-xs text-[#7a5a22]">
            Demo mode — connect Supabase in <code>.env.local</code> to save real
            data. Everything you see here uses sample studio data.
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
