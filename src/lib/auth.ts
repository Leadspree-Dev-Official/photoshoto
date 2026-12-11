import { redirect } from "next/navigation";
import { getSupabaseServer } from "./supabase/server";

export interface AuthUser {
  id: string;
  email: string | null;
  fullName: string | null;
}

export interface StudioRecord {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  bio: string | null;
  owner_name: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  country: string;
  service_areas: string[];
  genres: string[];
  languages: string[];
  years_experience: number;
  team_size: number;
  currency: string;
  status: string;
  verification: string;
  rating_avg: number;
  rating_count: number;
  plan_code: string;
  cover_url: string | null;
  logo_url: string | null;
  instant_book: boolean;
  travel_worldwide: boolean;
}

export interface StudioContext {
  user: AuthUser;
  studio: StudioRecord;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const supabase = await getSupabaseServer();
  if (!supabase) return null;

  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  return {
    id: data.user.id,
    email: data.user.email ?? null,
    fullName:
      (data.user.user_metadata?.full_name as string | undefined) ?? null,
  };
}

/**
 * Resolves the signed-in photographer's primary studio. RLS guarantees the
 * user can only read studios they belong to.
 */
export async function getStudioContext(): Promise<StudioContext | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await getSupabaseServer();
  if (!supabase) return null;

  const { data } = await supabase
    .from("photographer_studios")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .returns<StudioRecord[]>();

  const studio = data?.[0];
  if (!studio) return null;

  return { user, studio };
}

export async function requireStudio(): Promise<StudioContext> {
  const context = await getStudioContext();
  if (!context) {
    redirect("/onboarding");
  }
  return context;
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function isPlatformAdmin(): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  const supabase = await getSupabaseServer();
  if (!supabase) return false;
  const { data } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle<{ role: string | null }>();
  if (data?.role === "admin") return true;
  const { data: admin } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle<{ user_id: string }>();
  return Boolean(admin?.user_id);
}

export async function requirePlatformAdmin() {
  const ok = await isPlatformAdmin();
  if (!ok) redirect("/studio");
  const user = await requireUser();
  return user;
}
