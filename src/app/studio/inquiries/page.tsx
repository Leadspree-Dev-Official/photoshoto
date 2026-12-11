import Link from "next/link";
import { CalendarDays, MapPin, Wallet } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getInquiries } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { InquiryStatus } from "@/lib/types";

const STATUS_TONE: Record<InquiryStatus, "clay" | "gold" | "sage" | "neutral"> = {
  new: "clay",
  contacted: "gold",
  consult_scheduled: "gold",
  proposal_sent: "gold",
  won: "sage",
  lost: "neutral",
  archived: "neutral",
};

const COLUMNS: { key: InquiryStatus; label: string }[] = [
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
  { key: "consult_scheduled", label: "Consult" },
  { key: "proposal_sent", label: "Proposal" },
  { key: "won", label: "Booked" },
  { key: "lost", label: "Closed" },
];

export default async function InquiriesPage() {
  const { studio } = await resolveStudio();
  const inquiries = await getInquiries(studio.id);

  return (
    <div>
      <StudioPageHeader
        eyebrow="Inquiry inbox"
        title="Inquiries"
        description="Every lead from the marketplace, your website and referrals lands here first."
        actions={
          <Link href="/studio/billing" className={buttonStyles({ variant: "secondary" })}>
            <Wallet className="h-4 w-4" />
            Billing
          </Link>
        }
      />

      <div className="grid gap-5 px-6 py-8 md:grid-cols-2 xl:grid-cols-3">
        {COLUMNS.map((column) => {
          const items = inquiries.filter(
            (inquiry) =>
              column.key === "lost"
                ? inquiry.status === "lost" || inquiry.status === "archived"
                : inquiry.status === column.key,
          );

          return (
            <section key={column.key} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted">
                  {column.label}
                </h2>
                <span className="rounded-full bg-paper-deep px-2 py-0.5 text-xs font-medium text-ink-soft">
                  {items.length}
                </span>
              </div>

              <div className="space-y-3">
                {items.map((inquiry) => (
                  <Link
                    key={inquiry.id}
                    href={`/studio/inquiries/${inquiry.id}`}
                    className="block"
                  >
                    <Card className="transition hover:border-clay/50">
                      <CardBody className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {inquiry.name}
                            </p>
                            <p className="truncate text-xs text-muted">
                              {inquiry.email}
                            </p>
                          </div>
                          <Badge tone={STATUS_TONE[inquiry.status]}>
                            {inquiry.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3 w-3" />
                            {inquiry.eventDate
                              ? formatDate(inquiry.eventDate)
                              : "Date TBC"}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {inquiry.eventCity || "City TBC"}
                          </span>
                        </div>
                        {inquiry.budgetMax ? (
                          <p className="text-xs font-medium text-ink-soft">
                            Budget up to {formatCurrency(inquiry.budgetMax)}
                          </p>
                        ) : null}
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted">
                          {inquiry.message}
                        </p>
                      </CardBody>
                    </Card>
                  </Link>
                ))}

                {!items.length ? (
                  <div className="rounded-2xl border border-dashed border-line p-5 text-center text-xs text-muted">
                    Nothing here right now.
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
