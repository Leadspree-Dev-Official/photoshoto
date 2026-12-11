import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getInquiries } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/field";
import {
  convertInquiryAction,
  updateInquiryStatusAction,
} from "../actions";
import { formatCurrency, formatDate } from "@/lib/utils";

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "new", label: "Mark as new" },
  { value: "contacted", label: "Mark contacted" },
  { value: "consult_scheduled", label: "Consultation booked" },
  { value: "proposal_sent", label: "Proposal sent" },
  { value: "won", label: "Mark won" },
  { value: "lost", label: "Mark lost" },
];

export default async function InquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { studio, demoMode } = await resolveStudio();
  const inquiries = await getInquiries(studio.id);
  const inquiry = inquiries.find((item) => item.id === id);

  if (!inquiry) notFound();

  return (
    <div>
      <StudioPageHeader
        eyebrow={`${inquiry.genre} inquiry · ${inquiry.source}`}
        title={inquiry.name}
        description={inquiry.message}
        actions={
          <Link
            href="/studio/inquiries"
            className={buttonStyles({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to inbox
          </Link>
        }
      />

      <div className="grid gap-6 px-6 py-8 lg:grid-cols-[1.4fr_1fr] md:px-10">
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>The brief</CardTitle>
              <Badge tone={inquiry.status === "new" ? "clay" : "gold"}>
                {inquiry.status.replace("_", " ")}
              </Badge>
            </CardHeader>
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-paper-deep/60 p-4">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                  Event date
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm">
                  <CalendarDays className="h-3.5 w-3.5 text-clay" />
                  {inquiry.eventDate ? formatDate(inquiry.eventDate) : "To be confirmed"}
                </p>
              </div>
              <div className="rounded-xl bg-paper-deep/60 p-4">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                  Location
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm">
                  <MapPin className="h-3.5 w-3.5 text-clay" />
                  {inquiry.eventCity ? `${inquiry.eventCity}` : "To be confirmed"}
                  {inquiry.venue ? ` · ${inquiry.venue}` : ""}
                </p>
              </div>
              <div className="rounded-xl bg-paper-deep/60 p-4">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                  Budget
                </p>
                <p className="mt-1 text-sm">
                  {inquiry.budgetMin || inquiry.budgetMax
                    ? `${inquiry.budgetMin ? formatCurrency(inquiry.budgetMin) : "—"} – ${
                        inquiry.budgetMax ? formatCurrency(inquiry.budgetMax) : "—"
                      }`
                    : "Not shared"}
                </p>
              </div>
              <div className="rounded-xl bg-paper-deep/60 p-4">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">
                  Received
                </p>
                <p className="mt-1 text-sm">{formatDate(inquiry.createdAt, true)}</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Draft your reply</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              <Field label="Message">
                <Textarea
                  defaultValue={`Hi ${inquiry.name.split(" ")[0]},\n\nThank you for writing in — your date ${
                    inquiry.eventDate ? `on ${formatDate(inquiry.eventDate)}` : "plans"
                  } look lovely. I'd love to hear more about what you have in mind.\n\nWould a short call this week work for you?\n\nWarmly,\n${studio.name}`}
                />
              </Field>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={`mailto:${inquiry.email}?subject=Your%20inquiry%20with%20${encodeURIComponent(studio.name)}`}
                  className={buttonStyles({ variant: "clay" })}
                >
                  <Mail className="h-4 w-4" />
                  Reply by email
                </a>
                <span className="text-xs text-muted">
                  In demo mode messages are not sent — connect Supabase to enable
                  real email and WhatsApp replies.
                </span>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Client</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3 text-sm">
              <p className="flex items-center gap-2 text-ink-soft">
                <UserRound className="h-4 w-4 text-clay" />
                {inquiry.name}
              </p>
              <p className="flex items-center gap-2 text-ink-soft">
                <Mail className="h-4 w-4 text-clay" />
                {inquiry.email}
              </p>
              <p className="flex items-center gap-2 text-ink-soft">
                <Phone className="h-4 w-4 text-clay" />
                {inquiry.phone}
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Move forward</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3">
              <form
                action={async (formData: FormData) => {
                  "use server";
                  await updateInquiryStatusAction(formData);
                }}
                className="flex flex-wrap gap-2"
              >
                <input type="hidden" name="inquiryId" value={inquiry.id} />
                <input type="hidden" name="studioId" value={studio.id} />
                {STATUS_OPTIONS.slice(1, 4).map((option) => (
                  <Button key={option.value} name="status" value={option.value}>
                    {option.label}
                  </Button>
                ))}
              </form>

              {demoMode ? (
                <p className="rounded-xl border border-gold/40 bg-[#f9f0de] px-4 py-3 text-xs text-[#6d4f1d]">
                  Connect Supabase to convert this inquiry into a real project.
                </p>
              ) : (
                <form
                  action={async (formData: FormData) => {
                    "use server";
                    await convertInquiryAction(formData);
                  }}
                >
                  <input type="hidden" name="inquiryId" value={inquiry.id} />
                  <Button type="submit" variant="primary" className="w-full">
                    Convert to project
                  </Button>
                </form>
              )}

              <form
                action={async (formData: FormData) => {
                  "use server";
                  await updateInquiryStatusAction(formData);
                }}
                className="flex gap-2 border-t border-line pt-3"
              >
                <input type="hidden" name="inquiryId" value={inquiry.id} />
                <input type="hidden" name="studioId" value={studio.id} />
                <Button
                  name="status"
                  value="lost"
                  variant="secondary"
                  className="flex-1"
                >
                  Not a fit
                </Button>
                <Button
                  name="status"
                  value="archived"
                  variant="ghost"
                  className="flex-1"
                >
                  Archive
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
