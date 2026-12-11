"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  CalendarDays,
  Camera,
  FileSignature,
  FileText,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Receipt,
  Settings,
  ShieldCheck,
  Star,
  UserCog,
  Wallet,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/app/(auth)/actions";

const NAV_ITEMS = [
  { href: "/studio", label: "Dashboard", icon: LayoutDashboard },
  { href: "/studio/inquiries", label: "Inquiries", icon: Inbox },
  { href: "/studio/projects", label: "Projects", icon: FolderOpen },
  { href: "/studio/clients", label: "Clients", icon: Users },
  { href: "/studio/proposals", label: "Proposals", icon: FileText },
  { href: "/studio/contracts", label: "Contracts", icon: FileSignature },
  { href: "/studio/team", label: "Team", icon: UserCog },
  { href: "/studio/reviews", label: "Reviews", icon: Star },
  { href: "/studio/verification", label: "Verification", icon: ShieldCheck },
  { href: "/studio/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/studio/billing", label: "Billing", icon: Receipt },
  { href: "/studio/galleries", label: "Galleries", icon: ImageIcon },
  { href: "/studio/expenses", label: "Expenses", icon: Wallet },
  { href: "/studio/reports", label: "Reports", icon: BarChart3 },
  { href: "/studio/notifications", label: "Notifications", icon: Bell },
  { href: "/studio/packages", label: "Packages", icon: BarChart3 },
  { href: "/studio/portfolio", label: "Portfolio", icon: ImageIcon },
  { href: "/studio/website", label: "Website", icon: Globe },
  { href: "/studio/settings", label: "Settings", icon: Settings },
];

export function StudioSidebar({
  studioName,
  studioSlug,
  plan,
  verified,
}: {
  studioName: string;
  studioSlug: string;
  plan: string;
  verified: boolean;
}) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-[#fffdf8] lg:flex">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-paper">
          <Camera className="h-4.5 w-4.5" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-lg leading-tight">
            {studioName}
          </p>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted">
            {plan} {verified ? "· verified" : ""}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/studio"
              ? pathname === "/studio"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                active
                  ? "bg-ink text-paper"
                  : "text-ink-soft hover:bg-paper-deep hover:text-ink",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line px-3 py-4">
        <Link
          href={`/site/${studioSlug}`}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-soft transition hover:bg-paper-deep"
        >
          <Globe className="h-4 w-4" />
          View public site
        </Link>
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-ink-soft transition hover:bg-paper-deep"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
