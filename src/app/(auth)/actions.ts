"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";

export interface AuthFormState {
  error?: string;
}

function siteOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    `http://localhost:${process.env.PORT || 3000}`
  );
}

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return {
      error:
        "Supabase is not connected yet. Copy .env.example to .env.local and add your project keys.",
    };
  }

  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const next = String(formData.get("next") || "/studio");

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  redirect(next.startsWith("/") ? next : "/studio");
}

export async function signupAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return {
      error:
        "Supabase is not connected yet. Copy .env.example to .env.local and add your project keys.",
    };
  }

  const fullName = String(formData.get("fullName") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  if (!fullName || !email || password.length < 8) {
    return {
      error: "Add your name, a valid email and a password of 8+ characters.",
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${siteOrigin()}/auth/callback`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  // Email confirmation required — send them to login with a notice.
  if (!data.session) {
    redirect("/login?notice=check-email");
  }

  redirect("/onboarding");
}

export async function logoutAction() {
  const supabase = await getSupabaseServer();
  if (supabase) {
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function getSiteOrigin(): Promise<string> {
  const headerList = await headers();
  const host = headerList.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${host}`;
}

export async function forgotPasswordAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return { error: "Supabase is not connected yet. Add your project keys to enable password reset." };
  }
  const email = String(formData.get("email") || "").trim();
  if (!email) return { error: "Enter your email address." };

  const origin = await getSiteOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });
  if (error) return { error: error.message };
  redirect("/login?notice=reset-sent");
}

export async function resetPasswordAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return { error: "Supabase is not connected yet. Add your project keys to reset your password." };
  }
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  redirect("/studio");
}

export async function resendVerificationAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return { error: "Supabase is not connected yet. Add your project keys to resend verification." };
  }
  const email = String(formData.get("email") || "").trim();
  if (!email) return { error: "Enter your email address." };

  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${siteOrigin()}/auth/callback` },
  });
  if (error) return { error: error.message };
  redirect("/login?notice=check-email");
}

export async function signInWithGoogleAction(): Promise<void> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    redirect("/login?notice=google-unavailable");
  }
  const origin = await getSiteOrigin();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=/studio` },
  });
  if (error || !data.url) {
    redirect("/login?notice=google-unavailable");
  }
  redirect(data.url);
}

/* ------------------------------------------------------------ demo login */

const DEMO_EMAIL = "aarohi@photoshoto.demo";
const DEMO_PASSWORD = "DemoPass123!";

export interface DemoLoginState {
  error?: string;
}

/**
 * One-click entry into the demo studio.
 *
 * Without Supabase keys the studio pages render sample data without auth, so
 * we simply navigate there. With Supabase connected we sign in the seeded
 * demo account (supabase/seed.sql) so RLS-protected data flows through.
 */
export async function demoLoginAction(): Promise<DemoLoginState> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    redirect("/studio");
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });

  if (error || !data.session) {
    return {
      error:
        "This Supabase project doesn't have the demo account yet. Run supabase/seed.sql to create it (aarohi@photoshoto.demo / DemoPass123!), or create your own account.",
    };
  }

  redirect("/studio");
}
