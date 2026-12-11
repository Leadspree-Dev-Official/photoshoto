"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getStudioContext } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  checkProjectAvailability,
  describeConflicts,
  syncProjectAvailability,
} from "@/lib/availability";

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.");

const optionalDate = z.union([dateString, z.literal("")]).optional();

const projectStatus = z.enum([
  "inquiry",
  "consultation",
  "proposal",
  "booked",
  "pre_shoot",
  "shoot_day",
  "editing",
  "delivery",
  "completed",
  "cancelled",
]);

const projectSchema = z
  .object({
    title: z.string().min(2, "Give the project a name.").max(160),
    clientId: z.string().optional(),
    genre: z.string().min(2, "Choose a genre."),
    eventDate: dateString,
    eventEndDate: optionalDate,
    venue: z.string().max(200).optional(),
    city: z.string().max(120).optional(),
    packageId: z.string().optional(),
    packageName: z.string().max(160).optional(),
    totalValue: z.coerce.number().min(0).max(100_000_000),
    deliveryDue: optionalDate,
    nextAction: z.string().max(300).optional(),
    status: projectStatus,
    notes: z.string().max(2000).optional(),
  })
  .refine(
    (data) =>
      !data.eventEndDate || data.eventEndDate === "" || data.eventEndDate >= data.eventDate,
    {
      message: "End date must be on or after the start date.",
      path: ["eventEndDate"],
    },
  );

export interface ProjectFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

function parseProject(formData: FormData) {
  const parsed = projectSchema.safeParse({
    title: formData.get("title") ?? "",
    clientId: formData.get("clientId") || undefined,
    genre: formData.get("genre") ?? "",
    eventDate: formData.get("eventDate") ?? "",
    eventEndDate: formData.get("eventEndDate") || undefined,
    venue: formData.get("venue") || undefined,
    city: formData.get("city") || undefined,
    packageId: formData.get("packageId") || undefined,
    packageName: formData.get("packageName") || undefined,
    totalValue: formData.get("totalValue") || 0,
    deliveryDue: formData.get("deliveryDue") || undefined,
    nextAction: formData.get("nextAction") || undefined,
    status: formData.get("status") ?? "consultation",
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { success: false as const, fieldErrors };
  }

  return { success: true as const, data: parsed.data };
}

export async function createProjectAction(
  _prevState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) {
    return {
      error:
        "Connect Supabase and sign in to save projects. In demo mode this form is a preview.",
    };
  }

  const parsed = parseProject(formData);
  if (!parsed.success) {
    return { error: "Please fix the highlighted fields.", fieldErrors: parsed.fieldErrors };
  }

  const data = parsed.data;
  const conflicts = await checkProjectAvailability(supabase, context.studio.id, {
    start: data.eventDate,
    end: data.eventEndDate || data.eventDate,
  });

  if (conflicts.length) {
    return {
      error: `Those dates are not free: ${describeConflicts(conflicts)}. Choose another date or update the existing booking.`,
      fieldErrors: { eventDate: "Date conflict" },
    };
  }

  const { data: inserted, error } = await supabase
    .from("projects")
    .insert({
      studio_id: context.studio.id,
      client_id: data.clientId || null,
      package_id: data.packageId || null,
      title: data.title,
      genre: data.genre,
      event_date: data.eventDate,
      event_end_date: data.eventEndDate || null,
      venue: data.venue || null,
      city: data.city || null,
      status: data.status,
      total_value: data.totalValue,
      currency: context.studio.currency,
      package_name: data.packageName || null,
      delivery_due: data.deliveryDue || null,
      next_action: data.nextAction || null,
      shoot_details: data.notes ? { notes: data.notes } : {},
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message || "Could not create the project." };
  }

  await syncProjectAvailability(
    supabase,
    context.studio.id,
    inserted.id,
    data.eventDate,
    data.eventEndDate || null,
    data.status,
  );

  revalidatePath("/studio/projects");
  revalidatePath("/studio");
  redirect(`/studio/projects/${inserted.id}`);
}

export async function updateProjectAction(
  _prevState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) {
    return {
      error:
        "Connect Supabase and sign in to save projects. In demo mode this form is a preview.",
    };
  }

  const projectId = String(formData.get("projectId") || "");
  if (!projectId) return { error: "Missing project." };

  const parsed = parseProject(formData);
  if (!parsed.success) {
    return { error: "Please fix the highlighted fields.", fieldErrors: parsed.fieldErrors };
  }

  const data = parsed.data;
  const conflicts = await checkProjectAvailability(supabase, context.studio.id, {
    start: data.eventDate,
    end: data.eventEndDate || data.eventDate,
    excludeProjectId: projectId,
  });

  if (conflicts.length) {
    return {
      error: `Those dates are not free: ${describeConflicts(conflicts)}.`,
      fieldErrors: { eventDate: "Date conflict" },
    };
  }

  const { error } = await supabase
    .from("projects")
    .update({
      client_id: data.clientId || null,
      package_id: data.packageId || null,
      title: data.title,
      genre: data.genre,
      event_date: data.eventDate,
      event_end_date: data.eventEndDate || null,
      venue: data.venue || null,
      city: data.city || null,
      status: data.status,
      total_value: data.totalValue,
      package_name: data.packageName || null,
      delivery_due: data.deliveryDue || null,
      next_action: data.nextAction || null,
      shoot_details: data.notes ? { notes: data.notes } : {},
    })
    .eq("studio_id", context.studio.id)
    .eq("id", projectId);

  if (error) return { error: error.message };

  await syncProjectAvailability(
    supabase,
    context.studio.id,
    projectId,
    data.eventDate,
    data.eventEndDate || null,
    data.status,
  );

  revalidatePath("/studio/projects");
  revalidatePath(`/studio/projects/${projectId}`);
  revalidatePath("/studio");
  redirect(`/studio/projects/${projectId}`);
}

export async function updateProjectStatusAction(formData: FormData) {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;

  const projectId = String(formData.get("projectId") || "");
  const status = String(formData.get("status") || "");
  if (!projectId || !projectStatus.safeParse(status).success) return;

  const { data: project } = await supabase
    .from("projects")
    .select("event_date, event_end_date")
    .eq("studio_id", context.studio.id)
    .eq("id", projectId)
    .maybeSingle();

  if (!project) return;

  await supabase
    .from("projects")
    .update({ status })
    .eq("studio_id", context.studio.id)
    .eq("id", projectId);

  if (project.event_date) {
    await syncProjectAvailability(
      supabase,
      context.studio.id,
      projectId,
      project.event_date,
      project.event_end_date,
      status,
    );
  }

  revalidatePath("/studio/projects");
  revalidatePath(`/studio/projects/${projectId}`);
  revalidatePath("/studio");
}

export async function archiveProjectAction(formData: FormData) {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;

  const projectId = String(formData.get("projectId") || "");
  if (!projectId) return;

  await supabase
    .from("projects")
    .update({ archived_at: new Date().toISOString() })
    .eq("studio_id", context.studio.id)
    .eq("id", projectId);

  await supabase.from("availability_holds").delete().eq("project_id", projectId);
  await supabase.from("availability_days").delete().eq("project_id", projectId);

  revalidatePath("/studio/projects");
  revalidatePath("/studio");
  redirect("/studio/projects");
}

export async function requestReviewAction(formData: FormData): Promise<void> {
  const context = await getStudioContext();
  const supabase = await getSupabaseServer();
  if (!context || !supabase) return;
  const projectId = String(formData.get("projectId") || "");
  if (!projectId) return;
  await supabase.rpc("request_review", {
    p_studio: context.studio.id,
    p_project: projectId,
  });
  revalidatePath(`/studio/projects/${projectId}`);
  revalidatePath("/studio/reviews");
}
