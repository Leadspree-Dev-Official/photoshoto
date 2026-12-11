import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/studio/onboarding-form";
import { getStudioContext } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Set up your studio",
};

export default async function OnboardingPage() {
  const context = await getStudioContext();
  const ownerName = context?.user.fullName ?? undefined;

  if (context) {
    redirect("/studio");
  }

  // Not signed in (or Supabase unconfigured) — the proxy normally catches
  // this, but keep the page safe when it runs without session cookies.
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  if (supabaseConfigured) {
    redirect("/login?next=/onboarding");
  }

  return <OnboardingForm ownerName={ownerName} />;
}
