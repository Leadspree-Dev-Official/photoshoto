import { resolveStudio } from "@/lib/studio-context";
import { getSupabaseServer } from "@/lib/supabase/server";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { saveNotificationPrefsAction } from "./actions";
import { DEFAULT_PREFS, type NotificationPrefs } from "./prefs";

const ROWS: { key: keyof NotificationPrefs; label: string; hint: string }[] = [
  { key: "inquiryEmail", label: "New inquiry email", hint: "When a client submits an inquiry form." },
  { key: "paymentEmail", label: "Payment received email", hint: "When a payment is recorded." },
  { key: "reviewEmail", label: "Review submitted email", hint: "When a client leaves a review." },
  { key: "deliveryEmail", label: "Gallery delivered email", hint: "When a gallery is marked delivered." },
  { key: "reminderEmail", label: "Payment reminders", hint: "Upcoming/overdue invoice reminders (cron/worker backend-pending)." },
  { key: "whatsapp", label: "WhatsApp notifications", hint: "Requires WhatsApp provider setup (backend-pending)." },
];

export default async function NotificationSettingsPage() {
  const { studio, demoMode } = await resolveStudio();
  const supabase = await getSupabaseServer();
  let prefs: NotificationPrefs = DEFAULT_PREFS;
  if (!demoMode && supabase) {
    const { data } = await supabase.from("photographer_studios").select("settings").eq("id", studio.id).maybeSingle<any>();
    const stored = data?.settings?.notification_prefs;
    if (stored && typeof stored === "object") prefs = { ...DEFAULT_PREFS, ...stored };
  }

  return (
    <div>
      <StudioPageHeader eyebrow="Settings" title="Notification preferences" description="Choose which updates you get. Delivery (email/WhatsApp) is backend-pending; preferences are saved now." />
      <div className="px-6 py-8 md:px-10">
        <Card className="max-w-2xl">
          <CardHeader><CardTitle>Email & alerts</CardTitle></CardHeader>
          <CardBody>
            <form action={saveNotificationPrefsAction} className="space-y-4">
              {ROWS.map((row) => (
                <label key={row.key} className="flex items-start justify-between gap-4 rounded-xl border border-line bg-white/60 p-4">
                  <div>
                    <p className="text-sm font-medium">{row.label}</p>
                    <p className="text-xs text-muted">{row.hint}</p>
                  </div>
                  <input type="checkbox" name={row.key} defaultChecked={prefs[row.key]} className="mt-1 h-4 w-4 accent-[#a9562b]" />
                </label>
              ))}
              <Button type="submit" variant="clay" disabled={demoMode}>Save preferences</Button>
              {demoMode ? <p className="text-xs text-muted">Connect Supabase to save.</p> : null}
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
