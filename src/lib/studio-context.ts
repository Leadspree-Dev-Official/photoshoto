import { CURRENT_STUDIO } from "@/lib/demo";
import { requireStudio, type StudioRecord } from "@/lib/auth";

export function supabaseReady(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function demoStudioRecord(): StudioRecord {
  const demo = CURRENT_STUDIO;
  return {
    id: demo.id,
    slug: demo.slug,
    name: demo.name,
    tagline: demo.tagline,
    bio: demo.bio,
    owner_name: demo.ownerName,
    email: demo.email,
    phone: demo.phone,
    city: demo.city,
    state: demo.state ?? null,
    country: demo.country,
    service_areas: demo.serviceAreas,
    genres: demo.genres,
    languages: demo.languages,
    years_experience: demo.yearsExperience,
    team_size: demo.teamSize,
    currency: demo.currency,
    status: demo.status,
    verification: demo.verification,
    rating_avg: demo.rating,
    rating_count: demo.reviewCount,
    plan_code: "pro",
    cover_url: demo.coverUrl,
    logo_url: null,
    instant_book: demo.instantBook,
    travel_worldwide: demo.travelWorldwide,
  };
}

/**
 * Resolves the studio for studio pages. In demo mode (no Supabase keys) the
 * sample studio is used so the whole product can be explored without a
 * database; otherwise RLS-protected real data is returned.
 */
export async function resolveStudio(): Promise<{
  studio: StudioRecord;
  demoMode: boolean;
}> {
  if (!supabaseReady()) {
    return { studio: demoStudioRecord(), demoMode: true };
  }
  const { studio } = await requireStudio();
  return { studio, demoMode: false };
}
