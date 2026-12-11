"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";

const clientSchema = z
  .object({
    name: z.string().min(2, "Add the client's name.").max(120),
    email: z.string().email("Enter a valid email.").or(z.literal("")),
    phone: z.string().max(30).optional(),
    company: z.string().max(160).optional(),
    gstin: z.string().max(20).optional(),
    city: z.string().max(120).optional(),
    address: z.string().max(400).optional(),
    notes: z.string().max(2000).optional(),
    tags: z.string().max(400).optional(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: "Add an email or a phone number.",
    path: ["email"],
  });

export interface ClientFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

function parseForm(formData: FormData) {
  const parsed = clientSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") || undefined,
    company: formData.get("company") || undefined,
    gstin: formData.get("gstin") || undefined,
    city: formData.get("city") || undefined,
    address: formData.get("address") || undefined,
    notes: formData.get("notes") || undefined,
    tags: formData.get("tags") || undefined,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { success: false as const, fieldErrors };
  }

  const tags = (parsed.data.tags ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 12);

  return {
    success: true as const,
    data: { ...parsed.data, tags },
  };
}

export async function createClientAction(
  _prevState: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  const context = await getStudioContext();
  if (!context) {
    return {
      error:
        "Connect Supabase and sign in to save clients. In demo mode this form is a preview.",
    };
  }

  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: "Please fix the highlighted fields.", fieldErrors: parsed.fieldErrors };
  }

  const { studio } = context;
  const supabase = await getSupabaseServer();
  if (!supabase) return { error: "Database connection lost. Try again." };

  const data = parsed.data;

  if (data.email) {
    const { data: existing } = await supabase
      .from("clients")
      .select("id")
      .eq("studio_id", studio.id)
      .eq("email", data.email)
      .limit(1)
      .maybeSingle();
    if (existing?.id) {
      return {
        error: `A client with ${data.email} already exists. Open that client instead.`,
      };
    }
  }

  const { data: inserted, error } = await supabase
    .from("clients")
    .insert({
      studio_id: studio.id,
      name: data.name,
      email: data.email || null,
      phone: data.phone || null,
      company: data.company || null,
      gstin: data.gstin || null,
      city: data.city || null,
      address: data.address || null,
      notes: data.notes || null,
      tags: data.tags,
      source: "direct",
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message || "Could not create the client." };
  }

  revalidatePath("/studio/clients");
  revalidatePath("/studio");
  redirect(`/studio/clients/${inserted.id}`);
}

export async function updateClientAction(
  _prevState: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  const context = await getStudioContext();
  if (!context) {
    return {
      error:
        "Connect Supabase and sign in to save clients. In demo mode this form is a preview.",
    };
  }

  const clientId = String(formData.get("clientId") || "");
  if (!clientId) return { error: "Missing client." };

  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: "Please fix the highlighted fields.", fieldErrors: parsed.fieldErrors };
  }

  const supabase = await getSupabaseServer();
  if (!supabase) return { error: "Database connection lost. Try again." };

  const data = parsed.data;
  const { error } = await supabase
    .from("clients")
    .update({
      name: data.name,
      email: data.email || null,
      phone: data.phone || null,
      company: data.company || null,
      gstin: data.gstin || null,
      city: data.city || null,
      address: data.address || null,
      notes: data.notes || null,
      tags: data.tags,
    })
    .eq("studio_id", context.studio.id)
    .eq("id", clientId);

  if (error) return { error: error.message };

  revalidatePath("/studio/clients");
  revalidatePath(`/studio/clients/${clientId}`);
  redirect(`/studio/clients/${clientId}`);
}

export async function setClientArchivedAction(formData: FormData) {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;

  const clientId = String(formData.get("clientId") || "");
  const archived = String(formData.get("archived") || "") === "1";
  if (!clientId) return;

  await supabase
    .from("clients")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("studio_id", context.studio.id)
    .eq("id", clientId);

  revalidatePath("/studio/clients");
  revalidatePath(`/studio/clients/${clientId}`);
  redirect(
    archived ? "/studio/clients" : `/studio/clients/${clientId}`,
  );
}

export async function addClientNoteAction(formData: FormData) {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;

  const clientId = String(formData.get("clientId") || "");
  const body = String(formData.get("body") || "").trim();
  if (!clientId || body.length < 2) return;

  await supabase.from("client_notes").insert({
    studio_id: context.studio.id,
    client_id: clientId,
    body: body.slice(0, 4000),
    created_by: context.user.id,
  });

  revalidatePath(`/studio/clients/${clientId}`);
}

export async function createPortalLinkAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const clientId = String(formData.get("clientId") || "");
  if (!clientId) return;
  await supabase.rpc("ensure_client_portal_token", {
    p_studio: context.studio.id,
    p_client: clientId,
  });
  revalidatePath(`/studio/clients/${clientId}`);
}
