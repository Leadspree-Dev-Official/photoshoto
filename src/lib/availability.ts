import type { SupabaseClient } from "@supabase/supabase-js";

export interface AvailabilityConflict {
  type: "project" | "blocked" | "hold";
  label: string;
  date?: string;
}

interface ProjectDateRow {
  id: string;
  title: string;
  event_date: string | null;
  event_end_date: string | null;
  status: string;
}

function eachDate(start: string, end: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  let guard = 0;
  while (cursor <= last && guard < 120) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard += 1;
  }
  return dates;
}

export function projectDates(start: string, end?: string | null): string[] {
  return eachDate(start, end || start);
}

/**
 * Returns overlapping confirmed projects, blocked days and live holds for the
 * requested range. RLS limits everything to the caller's studio.
 */
export async function checkProjectAvailability(
  supabase: SupabaseClient,
  studioId: string,
  {
    start,
    end,
    excludeProjectId,
  }: {
    start: string;
    end?: string | null;
    excludeProjectId?: string;
  },
): Promise<AvailabilityConflict[]> {
  const last = end || start;
  const conflicts: AvailabilityConflict[] = [];

  const { data: projects } = await supabase
    .from("projects")
    .select("id, title, event_date, event_end_date, status")
    .eq("studio_id", studioId)
    .is("archived_at", null)
    .neq("status", "cancelled")
    .returns<ProjectDateRow[]>();

  for (const project of projects ?? []) {
    if (project.id === excludeProjectId) continue;
    if (!project.event_date) continue;
    const projectEnd = project.event_end_date || project.event_date;
    if (project.event_date <= last && projectEnd >= start) {
      conflicts.push({
        type: "project",
        label: `${project.title} (${project.event_date}${
          project.event_end_date && project.event_end_date !== project.event_date
            ? ` → ${project.event_end_date}`
            : ""
        })`,
        date: project.event_date,
      });
    }
  }

  const { data: blocked } = await supabase
    .from("availability_days")
    .select("date, status, project_id")
    .eq("studio_id", studioId)
    .gte("date", start)
    .lte("date", last)
    .in("status", ["booked", "blocked"])
    .returns<{ date: string; status: string; project_id: string | null }[]>();

  for (const day of blocked ?? []) {
    if (excludeProjectId && day.project_id === excludeProjectId) continue;
    conflicts.push({
      type: "blocked",
      label: `Date marked ${day.status}`,
      date: day.date,
    });
  }

  const { data: holds } = await supabase
    .from("availability_holds")
    .select("date, project_id")
    .eq("studio_id", studioId)
    .gte("date", start)
    .lte("date", last)
    .gt("expires_at", new Date().toISOString());

  for (const hold of holds ?? []) {
    if (excludeProjectId && hold.project_id === excludeProjectId) continue;
    conflicts.push({
      type: "hold",
      label: "Temporary hold on this date",
      date: hold.date as string,
    });
  }

  // De-duplicate by type+date so the message stays readable.
  const seen = new Set<string>();
  return conflicts.filter((conflict) => {
    const key = `${conflict.type}:${conflict.date ?? conflict.label}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function describeConflicts(conflicts: AvailabilityConflict[]): string {
  return conflicts
    .slice(0, 3)
    .map((conflict) => conflict.label)
    .join("; ");
}

const CONFIRMED_STATUSES = new Set([
  "booked",
  "pre_shoot",
  "shoot_day",
  "editing",
  "delivery",
  "completed",
]);

/**
 * Keeps availability in sync with a project:
 *  - confirmed shooting statuses block the days,
 *  - earlier pipeline stages place 48-hour holds,
 *  - cancelled projects release everything.
 */
export async function syncProjectAvailability(
  supabase: SupabaseClient,
  studioId: string,
  projectId: string,
  start: string,
  end: string | null | undefined,
  status: string,
): Promise<void> {
  const dates = projectDates(start, end);

  await supabase.from("availability_holds").delete().eq("project_id", projectId);
  await supabase
    .from("availability_days")
    .delete()
    .eq("project_id", projectId);

  if (status === "cancelled") return;

  if (CONFIRMED_STATUSES.has(status)) {
    await supabase.from("availability_days").upsert(
      dates.map((date) => ({
        studio_id: studioId,
        date,
        status: "booked" as const,
        project_id: projectId,
      })),
      { onConflict: "studio_id,date" },
    );
    return;
  }

  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
  await supabase.from("availability_holds").insert(
    dates.map((date) => ({
      studio_id: studioId,
      date,
      project_id: projectId,
      expires_at: expiresAt,
    })),
  );
}
