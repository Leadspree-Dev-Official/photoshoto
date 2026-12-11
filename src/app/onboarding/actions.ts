"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(2, "Your studio needs a name."),
  tagline: z.string().max(140).optional(),
  city: z.string().min(2, "Add your base city."),
  state: z.string().optional(),
  yearsExperience: z.coerce.number().min(0).max(60).default(0),
  teamSize: z.coerce.number().min(1).max(50).default(1),
  bio: z.string().min(20, "Write at least a couple of sentences about your work.").max(1200),
  genres: z.array(z.string()).min(1, "Pick at least one genre."),
  serviceAreas: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
});

export interface OnboardingState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

export async function createStudioAction(
  _prevState: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return {
      error:
        "Supabase is not connected yet. Copy .env.example to .env.local and add your project keys.",
    };
  }

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const genres = formData.getAll("genres").map(String).filter(Boolean);
  const parsed = schema.safeParse({
    name: formData.get("name"),
    tagline: formData.get("tagline") || undefined,
    city: formData.get("city"),
    state: formData.get("state") || undefined,
    yearsExperience: formData.get("yearsExperience") || 0,
    teamSize: formData.get("teamSize") || 1,
    bio: formData.get("bio"),
    genres,
    serviceAreas: String(formData.get("serviceAreas") || "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean),
    languages: String(formData.get("languages") || "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const data = parsed.data;
  const baseSlug = slugify(data.name) || `studio-${Date.now()}`;
  // Slug collisions get a short numeric suffix, retried a few times. Studio
  // creation goes through the security-definer RPC (direct inserts are revoked).
  let studioId: string | null = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const slug =
      attempt === 0 ? baseSlug : `${baseSlug}-${attempt + 1}`;
    const { data: created, error } = await supabase.rpc("create_studio", {
      p_name: data.name,
      p_slug: slug,
      p_tagline: data.tagline || null,
      p_bio: data.bio,
      p_owner_name: user.fullName || data.name,
      p_email: user.email,
      p_phone: null,
      p_city: data.city,
      p_state: data.state || null,
      p_genres: data.genres,
      p_service_areas: data.serviceAreas.length ? data.serviceAreas : [data.city],
      p_languages: data.languages.length ? data.languages : ["English"],
      p_years_experience: data.yearsExperience,
      p_team_size: data.teamSize,
    });

    if (!error && created) {
      studioId = created as string;
      break;
    }
    if (error && !String(error.message).includes("duplicate key")) {
      return { error: error.message };
    }
  }

  if (!studioId) {
    return { error: "That studio name is taken. Try a different name." };
  }

  redirect("/studio");
}
