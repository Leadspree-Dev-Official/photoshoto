import type { SupabaseClient } from "@supabase/supabase-js";

export interface ClientLookupInput {
  name: string;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  source?: string;
}

export function normalizePhone(value?: string | null): string {
  return (value ?? "").replace(/[^\d+]/g, "");
}

/**
 * Finds an existing client by email (case-insensitive via citext) or phone,
 * otherwise creates one. Shared by manual client creation and inquiry
 * conversion so a couple never gets duplicate records.
 */
export async function findOrCreateClient(
  supabase: SupabaseClient,
  studioId: string,
  input: ClientLookupInput,
): Promise<string | null> {
  const email = input.email?.trim().toLowerCase() || null;
  const phone = normalizePhone(input.phone) || null;

  if (email) {
    const { data } = await supabase
      .from("clients")
      .select("id")
      .eq("studio_id", studioId)
      .eq("email", email)
      .limit(1)
      .maybeSingle();
    if (data?.id) return data.id as string;
  }

  if (phone) {
    const { data } = await supabase
      .from("clients")
      .select("id")
      .eq("studio_id", studioId)
      .eq("phone", phone)
      .limit(1)
      .maybeSingle();
    if (data?.id) return data.id as string;
  }

  const { data, error } = await supabase
    .from("clients")
    .insert({
      studio_id: studioId,
      name: input.name,
      email,
      phone,
      city: input.city || null,
      source: input.source || "direct",
    })
    .select("id")
    .single();

  if (error) return null;
  return data?.id as string;
}
