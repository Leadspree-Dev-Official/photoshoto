import Link from "next/link";
import { requirePlatformAdmin } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (supabaseConfigured()) {
    await requirePlatformAdmin();
  }

  const nav = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/studios", label: "Studios" },
    { href: "/admin/reviews", label: "Reviews" },
  ];

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="border-b border-line bg-white/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-clay">PhotoShoto</p>
            <p className="font-display text-2xl">Admin console</p>
          </div>
          <nav className="flex flex-wrap gap-2 text-sm">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="rounded-full border border-line px-3 py-1.5 text-muted hover:text-ink">
                {item.label}
              </Link>
            ))}
            <Link href="/studio" className="rounded-full border border-line px-3 py-1.5 text-muted hover:text-ink">Studio</Link>
          </nav>
        </div>
        {!supabaseConfigured() ? (
          <div className="border-t border-line bg-[#f6ecd9] px-6 py-2 text-xs text-[#7a5a22]">
            Demo mode — admin data is sample-only. Connect Supabase + platform admin role for live moderation.
          </div>
        ) : null}
      </div>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
