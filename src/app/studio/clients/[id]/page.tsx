import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Mail, MapPin, Pencil, Phone, Receipt } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getClient, getClientNotes, getInvoices, getProjects } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/field";
import { addClientNoteAction, createPortalLinkAction, setClientArchivedAction } from "../actions";
import { getSupabaseServer } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { studio } = await resolveStudio();
  const client = await getClient(studio.id, id);
  if (!client) notFound();

  const [notes, projects, invoices] = await Promise.all([
    getClientNotes(studio.id, client.id),
    getProjects(studio.id),
    getInvoices(studio.id),
  ]);
  const supabase = await getSupabaseServer();
  let portalToken: string | null = null;
  if (supabase) {
    const { data } = await supabase.from("clients").select("portal_token").eq("id", client.id).maybeSingle<{ portal_token: string | null }>();
    portalToken = data?.portal_token ?? null;
  }

  const sameClient = (email: string, clientId?: string) =>
    clientId === client.id ||
    (Boolean(client.email) && email.toLowerCase() === client.email.toLowerCase());

  const clientProjects = projects.filter((project) =>
    sameClient(project.clientEmail, project.clientId),
  );
  const clientInvoices = invoices.filter((invoice) =>
    sameClient(invoice.clientEmail, invoice.clientId),
  );

  const lifetime = clientProjects.reduce((sum, project) => sum + project.totalValue, 0);
  const paid = clientInvoices.reduce((sum, invoice) => sum + invoice.amountPaid, 0);
  const outstanding = clientInvoices.reduce((sum, invoice) => sum + invoice.balanceDue, 0);

  return (
    <div>
      <StudioPageHeader
        eyebrow={client.archivedAt ? "Archived client" : "Client"}
        title={client.name}
        description={client.company || `Client since ${formatDate(client.createdAt)}`}
        badge={
          client.archivedAt
            ? { label: "archived", tone: "neutral" }
            : { label: client.source.replace("_", " "), tone: "gold" }
        }
        actions={
          <>
            <Link href="/studio/clients" className={buttonStyles({ variant: "ghost", size: "sm" })}>
              <ArrowLeft className="h-4 w-4" />
              Clients
            </Link>
            <Link
              href={`/studio/clients/${client.id}/edit`}
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              <Pencil className="h-4 w-4" />
              Edit
            </Link>
            <form action={setClientArchivedAction}>
              <input type="hidden" name="clientId" value={client.id} />
              <input type="hidden" name="archived" value={client.archivedAt ? "0" : "1"} />
              <Button type="submit" variant="ghost" size="sm">
                {client.archivedAt ? "Restore" : "Archive"}
              </Button>
            </form>
          </>
        }
      />

      <div className="grid gap-6 px-6 py-8 lg:grid-cols-[1.4fr_1fr] md:px-10">
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardBody className="p-5">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
                  Lifetime value
                </p>
                <p className="mt-1.5 font-display text-2xl">{formatCurrency(lifetime)}</p>
                <p className="mt-1 text-xs text-muted">{clientProjects.length} shoots</p>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="p-5">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
                  Collected
                </p>
                <p className="mt-1.5 font-display text-2xl">{formatCurrency(paid)}</p>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="p-5">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
                  Outstanding
                </p>
                <p className="mt-1.5 font-display text-2xl">{formatCurrency(outstanding)}</p>
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Projects</CardTitle>
              <Badge tone="neutral">{clientProjects.length}</Badge>
            </CardHeader>
            <CardBody className="space-y-3">
              {clientProjects.map((project) => (
                <Link
                  key={project.id}
                  href={`/studio/projects/${project.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white/60 p-4 transition hover:border-clay/50"
                >
                  <div>
                    <p className="text-sm font-medium">{project.title}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                      <CalendarDays className="h-3 w-3" />
                      {project.eventDate ? formatDate(project.eventDate) : "Date TBC"}
                      {project.city ? ` · ${project.city}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone="gold">{project.status.replace("_", " ")}</Badge>
                    <p className="text-sm font-medium">{formatCurrency(project.totalValue)}</p>
                  </div>
                </Link>
              ))}
              {!clientProjects.length ? (
                <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
                  No projects for this client yet.
                </p>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Invoices</CardTitle>
              <Badge tone="neutral">{clientInvoices.length}</Badge>
            </CardHeader>
            <CardBody className="space-y-3">
              {clientInvoices.map((invoice) => (
                <Link
                  key={invoice.id}
                  href={`/studio/billing/${invoice.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white/60 p-4 transition hover:border-clay/50"
                >
                  <div>
                    <p className="text-sm font-medium">{invoice.number}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      issued {formatDate(invoice.issueDate)} · due {formatDate(invoice.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={invoice.status === "paid" ? "sage" : "gold"}>
                      {invoice.status.replace("_", " ")}
                    </Badge>
                    <div className="text-right">
                      <p className="text-sm font-medium">{formatCurrency(invoice.totalAmount)}</p>
                      <p className="text-xs text-muted">{formatCurrency(invoice.balanceDue)} due</p>
                    </div>
                  </div>
                </Link>
              ))}
              {!clientInvoices.length ? (
                <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
                  No invoices yet.
                </p>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
              <p className="mt-1 text-xs text-muted">
                Call notes, preferences and billing instructions.
              </p>
            </CardHeader>
            <CardBody className="space-y-4">
              <form action={addClientNoteAction} className="space-y-3">
                <input type="hidden" name="clientId" value={client.id} />
                <Field label="Add a note">
                  <Textarea
                    name="body"
                    required
                    minLength={2}
                    placeholder="They prefer WhatsApp. Fewer posed portraits, more documentary coverage."
                  />
                </Field>
                <Button type="submit" size="sm">
                  Add note
                </Button>
              </form>
              <div className="space-y-3 border-t border-line pt-4">
                {notes.map((note) => (
                  <div key={note.id} className="rounded-xl bg-paper-deep/50 p-4">
                    <p className="text-sm leading-relaxed text-ink-soft">{note.body}</p>
                    <p className="mt-2 text-[0.65rem] uppercase tracking-[0.14em] text-muted">
                      {formatDate(note.createdAt, true)}
                    </p>
                  </div>
                ))}
                {!notes.length ? (
                  <p className="text-sm text-muted">No notes yet — add the first one above.</p>
                ) : null}
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Contact</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3 text-sm">
              {client.email ? (
                <a href={`mailto:${client.email}`} className="flex items-center gap-2 text-ink-soft hover:text-ink">
                  <Mail className="h-4 w-4 text-clay" />
                  {client.email}
                </a>
              ) : null}
              {client.phone ? (
                <a href={`tel:${client.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-ink-soft hover:text-ink">
                  <Phone className="h-4 w-4 text-clay" />
                  {client.phone}
                </a>
              ) : null}
              {client.city ? (
                <p className="flex items-center gap-2 text-ink-soft">
                  <MapPin className="h-4 w-4 text-clay" />
                  {client.city}
                  {client.country ? `, ${client.country}` : ""}
                </p>
              ) : null}
              {client.address ? (
                <p className="border-t border-line pt-3 text-xs leading-relaxed text-muted">
                  {client.address}
                </p>
              ) : null}
              {client.gstin ? (
                <p className="border-t border-line pt-3 text-xs text-muted">GSTIN {client.gstin}</p>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tags</CardTitle>
            </CardHeader>
            <CardBody className="flex flex-wrap gap-2">
              {client.tags.length ? (
                client.tags.map((tag) => (
                  <Badge key={tag} tone="neutral">
                    {tag}
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted">No tags yet.</p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Billing</CardTitle>
            </CardHeader>
            <CardBody className="space-y-2 text-sm">
              <p className="flex justify-between">
                <span className="text-muted">Source</span>
                <span className="capitalize">{client.source.replace("_", " ")}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-muted">Added</span>
                <span>{formatDate(client.createdAt)}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-muted">Invoices</span>
                <span>{clientInvoices.length}</span>
              </p>
              <Link
                href="/studio/billing/new"
                className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-clay link-underline"
              >
                <Receipt className="h-3.5 w-3.5" />
                Create an invoice
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Client portal</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3">
              {portalToken ? (
                <p className="break-all rounded-xl bg-paper-deep/50 px-3 py-2 text-xs text-clay">
                  {`${process.env.NEXT_PUBLIC_APP_URL || ""}/portal/${portalToken}`}
                </p>
              ) : (
                <p className="text-sm text-muted">Generate a private link so the client can view projects, invoices and galleries.</p>
              )}
              <form action={createPortalLinkAction}>
                <input type="hidden" name="clientId" value={client.id} />
                <Button type="submit" variant="secondary" size="sm" disabled={!supabase}>
                  {portalToken ? "Refresh portal link" : "Generate portal link"}
                </Button>
              </form>
              {!supabase ? <p className="text-xs text-muted">Connect Supabase to generate links.</p> : null}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
