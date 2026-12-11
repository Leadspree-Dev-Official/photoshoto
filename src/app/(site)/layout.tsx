import Link from "next/link";
import { Camera } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md">
        <div className="site-container flex h-16 items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-paper">
              <Camera className="h-4.5 w-4.5" />
            </span>
            <span className="font-display text-2xl tracking-tight">PhotoShoto</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-ink-soft md:flex">
            <Link href="/photographers" className="transition hover:text-ink">
              Discover
            </Link>
            <Link href="/photographers?genre=wedding" className="transition hover:text-ink">
              Weddings
            </Link>
            <Link href="/photographers?genre=portrait" className="transition hover:text-ink">
              Portraits
            </Link>
            <Link href="/photographers?genre=commercial" className="transition hover:text-ink">
              Commercial
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/studio"
                className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition hover:bg-ink-soft"
              >
                My studio
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden text-sm text-ink-soft transition hover:text-ink sm:block"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-full border border-ink px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-ink hover:text-paper"
                >
                  For photographers
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-line bg-[#fffdf8]">
        <div className="site-container grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="space-y-4">
            <p className="font-display text-2xl">PhotoShoto</p>
            <p className="max-w-xs text-sm leading-relaxed text-muted">
              The home for photographers and the people who hire them — a
              marketplace, a portfolio website and a business operating system
              in one.
            </p>
          </div>
          <div className="space-y-3 text-sm">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
              For couples
            </p>
            <Link href="/photographers" className="block text-ink-soft hover:text-ink">
              Discover photographers
            </Link>
            <Link href="/photographers?genre=wedding" className="block text-ink-soft hover:text-ink">
              Wedding photography
            </Link>
            <Link href="/photographers?genre=portrait" className="block text-ink-soft hover:text-ink">
              Portrait sessions
            </Link>
          </div>
          <div className="space-y-3 text-sm">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
              For photographers
            </p>
            <Link href="/signup" className="block text-ink-soft hover:text-ink">
              Join PhotoShoto
            </Link>
            <Link href="/studio/website" className="block text-ink-soft hover:text-ink">
              Website builder
            </Link>
            <Link href="/studio/billing" className="block text-ink-soft hover:text-ink">
              Milestone billing
            </Link>
          </div>
          <div className="space-y-3 text-sm">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
              Company
            </p>
            <p className="text-ink-soft">hello@photoshoto.com</p>
            <p className="text-ink-soft">Mumbai · Bengaluru</p>
            <p className="text-xs text-muted">© {new Date().getFullYear()} PhotoShoto</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
