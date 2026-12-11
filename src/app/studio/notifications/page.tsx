import { resolveStudio } from "@/lib/studio-context";
import { getCurrentUser } from "@/lib/auth";
import { getNotifications } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { markAllNotificationsReadAction, markNotificationReadAction } from "./actions";

const TYPE_TONE: Record<string, "clay" | "gold" | "sage" | "neutral"> = {
  inquiry: "clay",
  payment: "sage",
  delivery: "gold",
  review: "gold",
  system: "neutral",
};

export default async function NotificationsPage() {
  const { demoMode } = await resolveStudio();
  const user = await getCurrentUser();
  const notifications = await getNotifications(user?.id || "");

  return (
    <div>
      <StudioPageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Inquiry, payment, delivery and system updates. (Email/WhatsApp dispatch is backend-pending.)"
        actions={
          !demoMode && notifications.some((n) => !n.read) ? (
            <form action={markAllNotificationsReadAction}>
              <Button type="submit" variant="secondary" size="sm">Mark all read</Button>
            </form>
          ) : undefined
        }
      />
      <div className="space-y-3 px-6 py-8 md:px-10">
        {notifications.map((n) => (
          <Card key={n.id}>
            <CardBody className="flex flex-wrap items-start justify-between gap-3 p-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge tone={TYPE_TONE[n.type] ?? "neutral"}>{n.type}</Badge>
                  {!n.read ? <span className="h-1.5 w-1.5 rounded-full bg-clay" /> : null}
                </div>
                <p className="text-sm font-medium">{n.title}</p>
                {n.body ? <p className="text-sm text-muted">{n.body}</p> : null}
                <p className="text-xs text-muted">{formatDate(n.createdAt, true)}</p>
              </div>
              <div className="flex items-center gap-3">
                {n.href ? <Link href={n.href} className="text-xs font-medium text-clay link-underline">Open</Link> : null}
                {!demoMode && !n.read ? (
                  <form action={markNotificationReadAction}>
                    <input type="hidden" name="id" value={n.id} />
                    <button type="submit" className="text-xs text-muted hover:text-ink">Mark read</button>
                  </form>
                ) : null}
              </div>
            </CardBody>
          </Card>
        ))}
        {!notifications.length ? (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">
            No notifications yet. {demoMode ? "Connect Supabase to receive live updates." : "You're all caught up."}
          </div>
        ) : null}
      </div>
    </div>
  );
}
