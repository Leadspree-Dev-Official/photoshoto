import Link from "next/link";
import { Archive, Mail, Phone, Plus, Search } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getClients, getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; archived?: string }>;
}) {
  const params = await searchParams;
  const { studio, demoMode } = await resolveStudio();
  const [clients, projects] = await Promise.all([
    getClients(studio.id, {
      query: params.q,
      includeArchived: params.archived === "1",
    }),
    getProjects(studio.id),
  ]);

  const statsFor = (clientId: string, email: string) => {
    const matches = projects.filter(
      (project) =>
        project.clientId === clientId ||
        (email && project.clientEmail.toLowerCase() === email.toLowerCase()),
    );
    return {
      count: matches.length,
      value: matches.reduce((sum, project) => sum + project.totalValue, 0),
      outstanding: matches.reduce(
        (sum, project) => sum + Math.max(0, project.totalValue - project.amountPaid),
        0,
      ),
    };
  };

  return (
    <div>
      <StudioPageHeader
        eyebrow="Relationships"
        title="Clients"
        description="Everyone you shoot for, with their projects, invoices and notes in one place."
        actions={
          <Link
            href="/studio/clients/new"
            className={buttonStyles({ variant: "primary" })}
          >
            <Plus className="h-4 w-4" />
            New client
          </Link>
        }
      />

      <div className="px-6 py-8 md:px-10">
        <form className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-52">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={params.q || ""}
              placeholder="Search by name, email or phone…"
              className="h-11 w-full rounded-xl border border-line bg-white pl-9 pr-3.5 text-sm outline-none placeholder:text-muted/70 focus:border-clay"
            />
          </div>
          {params.archived === "1" ? (
            <input type="hidden" name="archived" value="1" />
          ) : null}
          <button
            type="submit"
            className={buttonStyles({ variant: "secondary", size: "md" })}
          >
            Search
          </button>
          <Link
            href={params.archived === "1" ? "/studio/clients" : "/studio/clients?archived=1"}
            className={buttonStyles({
              variant: params.archived === "1" ? "primary" : "ghost",
              size: "md",
            })}
          >
            <Archive className="h-4 w-4" />
            {params.archived === "1" ? "Showing archived" : "Show archived"}
          </Link>
        </form>

        {demoMode ? (
          <p className="mb-5 rounded-xl border border-gold/40 bg-[#f9f0de] px-4 py-3 text-xs text-[#6d4f1d]">
            Demo mode — sample clients. Connect Supabase to create real clients.
          </p>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {clients.map((client) => {
            const stats = statsFor(client.id, client.email);
            return (
              <Link key={client.id} href={`/studio/clients/${client.id}`} className="block">
                <Card className="h-full transition hover:border-clay/50">
                  <CardBody className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-display text-xl leading-tight">
                          {client.name}
                        </p>
                        <p className="mt-1 truncate text-xs text-muted">
                          {client.company || client.city || "—"}
                        </p>
                      </div>
                      {client.archivedAt ? (
                        <Badge tone="neutral">archived</Badge>
                      ) : (
                        <Badge tone="sage">active</Badge>
                      )}
                    </div>

                    <div className="space-y-1.5 text-xs text-muted">
                      {client.email ? (
                        <p className="flex items-center gap-2 truncate">
                          <Mail className="h-3 w-3 text-clay" />
                          {client.email}
                        </p>
                      ) : null}
                      {client.phone ? (
                        <p className="flex items-center gap-2">
                          <Phone className="h-3 w-3 text-clay" />
                          {client.phone}
                        </p>
                      ) : null}
                    </div>

                    {client.tags.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {client.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag} tone="neutral">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    ) : null}

                    <div className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
                      <div>
                        <p className="font-display text-lg">{stats.count}</p>
                        <p className="text-[0.6rem] uppercase tracking-[0.12em] text-muted">
                          shoots
                        </p>
                      </div>
                      <div>
                        <p className="font-display text-lg">
                          {formatCurrency(stats.value, "INR", true)}
                        </p>
                        <p className="text-[0.6rem] uppercase tracking-[0.12em] text-muted">
                          lifetime
                        </p>
                      </div>
                      <div>
                        <p className="font-display text-lg">
                          {formatCurrency(stats.outstanding, "INR", true)}
                        </p>
                        <p className="text-[0.6rem] uppercase tracking-[0.12em] text-muted">
                          due
                        </p>
                      </div>
                    </div>

                    <p className="text-[0.65rem] text-muted">
                      Added {formatDate(client.createdAt)}
                    </p>
                  </CardBody>
                </Card>
              </Link>
            );
          })}

          {!clients.length ? (
            <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted sm:col-span-2 xl:col-span-3">
              {params.q
                ? `No clients match “${params.q}”.`
                : "No clients yet. Add your first client or convert an inquiry."}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
