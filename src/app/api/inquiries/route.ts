import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const schema = z.object({
  studioSlug: z.string().min(1).max(80),
  name: z.string().min(2).max(120),
  email: z.string().email().max(160),
  phone: z.string().min(5).max(30),
  genre: z.string().min(2).max(40),
  eventDate: z.string().date().nullable().optional(),
  eventCity: z.string().max(120).nullable().optional(),
  venue: z.string().max(200).nullable().optional(),
  budgetMin: z.number().nonnegative().nullable().optional(),
  budgetMax: z.number().nonnegative().nullable().optional(),
  message: z.string().min(10).max(4000),
});

// Naive in-memory rate limit per IP. Edge/proxy-level limiting (Turnstile)
// will replace this before production traffic.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return true;
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many inquiries from this network. Try again in a minute." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid inquiry." },
      { status: 400 },
    );
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          "The marketplace backend is not connected yet. Add your Supabase keys to .env.local and restart.",
      },
      { status: 503 },
    );
  }

  const { data: studio } = await admin
    .from("photographer_studios")
    .select("id, currency")
    .eq("slug", parsed.data.studioSlug)
    .eq("status", "active")
    .single();

  if (!studio) {
    return NextResponse.json(
      { error: "This studio is not accepting inquiries right now." },
      { status: 404 },
    );
  }

  const responseDue = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const { error } = await admin.from("inquiries").insert({
    studio_id: studio.id,
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    genre: parsed.data.genre,
    event_date: parsed.data.eventDate ?? null,
    event_city: parsed.data.eventCity ?? null,
    venue: parsed.data.venue ?? null,
    budget_min: parsed.data.budgetMin ?? null,
    budget_max: parsed.data.budgetMax ?? null,
    message: parsed.data.message,
    source: "marketplace",
    status: "new",
    response_due_at: responseDue.toISOString(),
  });

  if (error) {
    return NextResponse.json(
      { error: "Could not deliver your inquiry. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
