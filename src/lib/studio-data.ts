import { getSupabaseServer } from "@/lib/supabase/server";
import {
  CURRENT_STUDIO,
  DEMO_CLIENTS,
  DEMO_CLIENT_NOTES,
  DEMO_EXPENSES,
  DEMO_GALLERIES,
  DEMO_INQUIRIES,
  DEMO_INVOICES,
  DEMO_NOTIFICATIONS,
  DEMO_PROJECTS,
} from "@/lib/demo";
import type {
  Client,
  ClientGallery,
  ClientNote,
  Contract,
  Expense,
  Inquiry,
  Invoice,
  Milestone,
  Notification,
  Package,
  Payment,
  Project,
  Proposal,
} from "@/lib/types";
import type { StudioRecord } from "@/lib/auth";

interface InquiryRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  genre: string;
  event_date: string | null;
  event_city: string | null;
  venue: string | null;
  budget_min: number | null;
  budget_max: number | null;
  message: string | null;
  source: string;
  status: string;
  created_at: string;
  responded_at: string | null;
}

interface ProjectRow {
  id: string;
  title: string;
  genre: string;
  event_date: string | null;
  event_end_date: string | null;
  venue: string | null;
  city: string | null;
  status: string;
  total_value: number;
  amount_paid: number;
  currency: string;
  package_name: string | null;
  delivery_due: string | null;
  next_action: string | null;
  shoot_details: Record<string, unknown> | null;
  created_at: string;
  archived_at: string | null;
  review_token: string | null;
  review_requested_at: string | null;
  clients: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
  } | null;
}

interface MilestoneRow {
  id: string;
  name: string;
  amount: number;
  percentage: number;
  due_date: string;
  trigger: string;
  offset_days: number | null;
  status: string;
  non_refundable: boolean;
  paid_at: string | null;
}

interface InvoiceRow {
  id: string;
  number: string;
  project_id: string | null;
  client_id: string | null;
  issue_date: string;
  due_date: string;
  currency: string;
  items: Invoice["items"];
  discount_type: string;
  discount_value: number;
  tax_type: string;
  tax_inclusive: boolean;
  is_interstate: boolean;
  cgst: number;
  sgst: number;
  igst: number;
  place_of_supply: string | null;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  status: string;
  notes: string | null;
  terms: string | null;
  public_token: string | null;
  template_id: string;
  created_at: string;
  projects: { title: string } | null;
  clients: { id: string; name: string; email: string | null } | null;
  invoice_milestones: MilestoneRow[] | null;
}

interface PackageRow {
  id: string;
  name: string;
  slug: string;
  genre: string;
  description: string | null;
  base_price: number;
  currency: string;
  duration_hours: number;
  deliverables: string[] | null;
  includes_second_shooter: boolean;
  travel_included: boolean;
}

function mapPackage(row: PackageRow, studioId: string): Package {
  return {
    id: row.id,
    studioId,
    name: row.name,
    genre: row.genre as Package["genre"],
    description: row.description ?? "",
    price: Number(row.base_price),
    currency: row.currency,
    durationHours: Number(row.duration_hours),
    deliverables: Array.isArray(row.deliverables) ? row.deliverables : [],
    includesSecondShooter: row.includes_second_shooter,
    travelIncluded: row.travel_included,
    addons: Array.isArray((row as any).addons) ? (row as any).addons : [],
  };
}

interface GalleryRow {
  id: string;
  project_id: string | null;
  title: string;
  client_name: string | null;
  status: string;
  cover_url: string | null;
  delivered_at: string | null;
  expires_at: string | null;
  gallery_assets: { count: number }[] | null;
}

interface ExpenseRow {
  id: string;
  project_id: string | null;
  category: string;
  vendor: string | null;
  description: string | null;
  amount: number;
  currency: string;
  date: string;
  billable: boolean;
  receipt_url: string | null;
}

interface PaymentRow {
  id: string;
  studio_id: string;
  invoice_id: string;
  milestone_id: string | null;
  amount: number;
  currency: string;
  method: string;
  status: string;
  reference: string | null;
  notes: string | null;
  paid_at: string;
  created_at: string;
}

interface ProposalRow {
  id: string;
  studio_id: string;
  project_id: string | null;
  title: string;
  client_name: string;
  client_email: string | null;
  issue_date: string;
  valid_until: string | null;
  summary: string | null;
  sections: { id: string; title: string; content: string }[] | null;
  items: Invoice["items"];
  total_amount: number;
  currency: string;
  status: string;
  public_token: string | null;
  created_at: string;
}

interface ContractRow {
  id: string;
  studio_id: string;
  project_id: string | null;
  title: string;
  client_name: string;
  client_email: string | null;
  body: string;
  status: string;
  public_token: string | null;
  document_hash: string | null;
  signed_at: string | null;
  signer_name: string | null;
  audit_trail: { at: string; action: string; ip?: string; userAgent?: string }[] | null;
  created_at: string;
}

interface ClientRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  company: string | null;
  gstin: string | null;
  notes: string | null;
  tags: string[] | null;
  source: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

interface ClientNoteRow {
  id: string;
  studio_id: string;
  client_id: string;
  body: string;
  created_by: string | null;
  created_at: string;
}

function mapClient(row: ClientRow): Client {
  return {
    id: row.id,
    studioId: "",
    name: row.name,
    email: row.email ?? "",
    phone: row.phone ?? "",
    address: row.address ?? undefined,
    city: row.city ?? undefined,
    country: row.country ?? "India",
    company: row.company ?? undefined,
    gstin: row.gstin ?? undefined,
    notes: row.notes ?? undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    source: row.source ?? "direct",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    archivedAt: row.archived_at ?? undefined,
  };
}

function mapClientNote(row: ClientNoteRow): ClientNote {
  return {
    id: row.id,
    studioId: row.studio_id,
    clientId: row.client_id,
    body: row.body,
    createdBy: row.created_by ?? undefined,
    createdAt: row.created_at,
  };
}

function mapInquiry(row: InquiryRow): Inquiry {
  return {
    id: row.id,
    name: row.name,
    email: row.email ?? "",
    phone: row.phone ?? "",
    genre: row.genre as Inquiry["genre"],
    eventDate: row.event_date ?? undefined,
    eventCity: row.event_city ?? undefined,
    venue: row.venue ?? undefined,
    budgetMin: row.budget_min ?? undefined,
    budgetMax: row.budget_max ?? undefined,
    message: row.message ?? "",
    source: row.source as Inquiry["source"],
    status: row.status as Inquiry["status"],
    createdAt: row.created_at,
    respondedAt: row.responded_at ?? undefined,
    studioId: "",
  };
}

function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    studioId: "",
    clientId: row.clients?.id,
    clientName: row.clients?.name ?? "Client",
    clientEmail: row.clients?.email ?? "",
    clientPhone: row.clients?.phone ?? "",
    title: row.title,
    genre: row.genre as Project["genre"],
    eventDate: row.event_date ?? "",
    eventEndDate: row.event_end_date ?? undefined,
    venue: row.venue ?? "",
    city: row.city ?? "",
    status: row.status as Project["status"],
    totalValue: Number(row.total_value),
    amountPaid: Number(row.amount_paid),
    currency: row.currency,
    packageName: row.package_name ?? "",
    deliveryDue: row.delivery_due ?? undefined,
    nextAction: row.next_action ?? undefined,
    notes:
      row.shoot_details && typeof row.shoot_details.notes === "string"
        ? (row.shoot_details.notes as string)
        : undefined,
    createdAt: row.created_at,
    archivedAt: row.archived_at ?? undefined,
    reviewToken: row.review_token ?? undefined,
    reviewRequestedAt: row.review_requested_at ?? undefined,
  };
}

function mapMilestone(row: MilestoneRow): Milestone {
  return {
    id: row.id,
    name: row.name,
    amount: Number(row.amount),
    percentage: Number(row.percentage),
    dueDate: row.due_date,
    trigger: row.trigger as Milestone["trigger"],
    offsetDays: row.offset_days ?? undefined,
    status: row.status as Milestone["status"],
    nonRefundable: row.non_refundable,
    paidAt: row.paid_at ?? undefined,
  };
}

function mapInvoice(row: InvoiceRow): Invoice {
  return {
    id: row.id,
    number: row.number,
    studioId: "",
    projectId: row.project_id ?? undefined,
    clientId: row.client_id ?? row.clients?.id ?? undefined,
    clientName: row.clients?.name ?? "Client",
    clientEmail: row.clients?.email ?? "",
    issueDate: row.issue_date,
    dueDate: row.due_date,
    currency: row.currency,
    items: row.items ?? [],
    discountType: row.discount_type as Invoice["discountType"],
    discountValue: Number(row.discount_value),
    taxType: row.tax_type as Invoice["taxType"],
    taxInclusive: row.tax_inclusive,
    isInterstate: row.is_interstate,
    cgst: Number(row.cgst ?? 0),
    sgst: Number(row.sgst ?? 0),
    igst: Number(row.igst ?? 0),
    placeOfSupply: row.place_of_supply ?? undefined,
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discount_amount),
    taxAmount: Number(row.tax_amount),
    totalAmount: Number(row.total_amount),
    amountPaid: Number(row.amount_paid),
    balanceDue: Number(row.balance_due),
    status: row.status as Invoice["status"],
    notes: row.notes ?? undefined,
    terms: row.terms ?? undefined,
    milestones: (row.invoice_milestones ?? []).map(mapMilestone),
    publicToken: row.public_token ?? undefined,
    templateId: row.template_id,
    createdAt: row.created_at,
  };
}

function mapGallery(row: GalleryRow): ClientGallery {
  return {
    id: row.id,
    studioId: "",
    projectId: row.project_id ?? undefined,
    title: row.title,
    clientName: row.client_name ?? "Client",
    status: row.status as ClientGallery["status"],
    imageCount: row.gallery_assets?.[0]?.count ?? 0,
    coverUrl: row.cover_url ?? CURRENT_STUDIO.coverUrl,
    deliveredAt: row.delivered_at ?? undefined,
    expiresAt: row.expires_at ?? undefined,
    downloads: 0,
  };
}

function mapExpense(row: ExpenseRow): Expense {
  return {
    id: row.id,
    studioId: "",
    projectId: row.project_id ?? undefined,
    category: row.category,
    vendor: row.vendor ?? "",
    description: row.description ?? "",
    amount: Number(row.amount),
    currency: row.currency,
    date: row.date,
    billable: row.billable,
    receiptUrl: row.receipt_url ?? undefined,
  };
}

function mapPayment(row: PaymentRow): Payment {
  return {
    id: row.id,
    studioId: row.studio_id,
    invoiceId: row.invoice_id,
    milestoneId: row.milestone_id ?? undefined,
    amount: Number(row.amount),
    currency: row.currency,
    method: row.method,
    status: row.status,
    reference: row.reference ?? undefined,
    notes: row.notes ?? undefined,
    paidAt: row.paid_at,
    createdAt: row.created_at,
  };
}

function mapProposal(row: ProposalRow): Proposal {
  return {
    id: row.id,
    studioId: row.studio_id,
    projectId: row.project_id ?? undefined,
    title: row.title,
    clientName: row.client_name,
    clientEmail: row.client_email ?? "",
    issueDate: row.issue_date,
    validUntil: row.valid_until ?? undefined,
    summary: row.summary ?? undefined,
    sections: Array.isArray(row.sections) ? row.sections : [],
    items: Array.isArray(row.items) ? row.items : [],
    totalAmount: Number(row.total_amount),
    currency: row.currency,
    status: row.status as Proposal["status"],
    publicToken: row.public_token ?? undefined,
    createdAt: row.created_at,
  };
}

function mapContract(row: ContractRow): Contract {
  return {
    id: row.id,
    studioId: row.studio_id,
    projectId: row.project_id ?? undefined,
    title: row.title,
    clientName: row.client_name,
    clientEmail: row.client_email ?? "",
    body: row.body ?? "",
    status: row.status as Contract["status"],
    publicToken: row.public_token ?? undefined,
    documentHash: row.document_hash ?? undefined,
    signedAt: row.signed_at ?? undefined,
    signerName: row.signer_name ?? undefined,
    auditTrail: Array.isArray(row.audit_trail) ? row.audit_trail : [],
    createdAt: row.created_at,
  };
}

export async function getInquiries(
  studioId: string,
): Promise<Inquiry[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) return DEMO_INQUIRIES;

  const { data } = await supabase
    .from("inquiries")
    .select("*")
    .eq("studio_id", studioId)
    .order("created_at", { ascending: false })
    .returns<InquiryRow[]>();

  return (data ?? []).map(mapInquiry);
}

export async function getProjects(
  studioId: string,
  options: { includeArchived?: boolean } = {},
): Promise<Project[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return DEMO_PROJECTS.filter(
      (project) => options.includeArchived || !project.archivedAt,
    );
  }

  let request = supabase
    .from("projects")
    .select("*, clients (id, name, email, phone)")
    .eq("studio_id", studioId)
    .order("event_date", { ascending: true, nullsFirst: false });

  if (!options.includeArchived) {
    request = request.is("archived_at", null);
  }

  const { data } = await request.returns<ProjectRow[]>();
  return (data ?? []).map(mapProject);
}

export async function getProject(
  studioId: string,
  projectId: string,
): Promise<Project | null> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return DEMO_PROJECTS.find((project) => project.id === projectId) ?? null;
  }

  const { data } = await supabase
    .from("projects")
    .select("*, clients (id, name, email, phone)")
    .eq("studio_id", studioId)
    .eq("id", projectId)
    .maybeSingle<ProjectRow>();

  return data ? mapProject(data) : null;
}

export async function getPackages(studioId: string): Promise<Package[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) return CURRENT_STUDIO.packages;

  const { data } = await supabase
    .from("service_packages")
    .select("*")
    .eq("studio_id", studioId)
    .eq("status", "active")
    .order("sort_order", { ascending: true })
    .returns<PackageRow[]>();

  return (data ?? []).map((row) => mapPackage(row, studioId));
}

export async function getInvoices(studioId: string): Promise<Invoice[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) return DEMO_INVOICES;

  const { data } = await supabase
    .from("invoices")
    .select(
      "*, projects (title), clients (id, name, email), invoice_milestones (*)",
    )
    .eq("studio_id", studioId)
    .order("created_at", { ascending: false })
    .returns<InvoiceRow[]>();

  return (data ?? []).map(mapInvoice);
}

export async function getGalleries(studioId: string): Promise<ClientGallery[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) return DEMO_GALLERIES;

  const { data } = await supabase
    .from("client_galleries")
    .select("*, gallery_assets (count)")
    .eq("studio_id", studioId)
    .order("created_at", { ascending: false })
    .returns<GalleryRow[]>();

  return (data ?? []).map(mapGallery);
}

export async function getExpenses(studioId: string): Promise<Expense[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) return DEMO_EXPENSES;

  const { data } = await supabase
    .from("expenses")
    .select("*")
    .eq("studio_id", studioId)
    .order("date", { ascending: false })
    .returns<ExpenseRow[]>();

  return (data ?? []).map(mapExpense);
}

export async function getInvoicePayments(
  studioId: string,
  invoiceId: string,
): Promise<Payment[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) return [];

  const { data } = await supabase
    .from("payments")
    .select("*")
    .eq("studio_id", studioId)
    .eq("invoice_id", invoiceId)
    .order("paid_at", { ascending: false })
    .returns<PaymentRow[]>();

  return (data ?? []).map(mapPayment);
}

export async function getProposals(studioId: string): Promise<Proposal[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) return [];
  const { data } = await supabase
    .from("proposals")
    .select("*")
    .eq("studio_id", studioId)
    .order("created_at", { ascending: false })
    .returns<ProposalRow[]>();
  return (data ?? []).map(mapProposal);
}

export async function getContracts(studioId: string): Promise<Contract[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) return [];
  const { data } = await supabase
    .from("contracts")
    .select("*")
    .eq("studio_id", studioId)
    .order("created_at", { ascending: false })
    .returns<ContractRow[]>();
  return (data ?? []).map(mapContract);
}

export async function getClients(
  studioId: string,
  options: { query?: string; includeArchived?: boolean } = {},
): Promise<Client[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    const query = (options.query ?? "").trim().toLowerCase();
    return DEMO_CLIENTS.filter((client) => {
      if (!options.includeArchived && client.archivedAt) return false;
      if (!query) return true;
      return [client.name, client.email, client.phone, client.company]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }

  let request = supabase
    .from("clients")
    .select("*")
    .eq("studio_id", studioId)
    .order("name", { ascending: true });

  if (!options.includeArchived) {
    request = request.is("archived_at", null);
  }

  const query = (options.query ?? "").trim().replace(/[%_,]/g, "");
  if (query) {
    request = request.or(
      `name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%`,
    );
  }

  const { data } = await request.returns<ClientRow[]>();
  return (data ?? []).map(mapClient);
}

export async function getClient(
  studioId: string,
  clientId: string,
): Promise<Client | null> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return (
      DEMO_CLIENTS.find(
        (client) =>
          client.id === clientId || client.id.endsWith(clientId),
      ) ?? null
    );
  }

  const { data } = await supabase
    .from("clients")
    .select("*")
    .eq("studio_id", studioId)
    .eq("id", clientId)
    .maybeSingle<ClientRow>();

  return data ? mapClient(data) : null;
}

export async function getClientNotes(
  studioId: string,
  clientId: string,
): Promise<ClientNote[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return DEMO_CLIENT_NOTES.filter((note) => note.clientId === clientId).sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt),
    );
  }

  const { data } = await supabase
    .from("client_notes")
    .select("*")
    .eq("studio_id", studioId)
    .eq("client_id", clientId)
    .order("created_at", { ascending: false })
    .returns<ClientNoteRow[]>();

  return (data ?? []).map(mapClientNote);
}

export function demoNotifications(): Notification[] {
  return DEMO_NOTIFICATIONS;
}

export type { StudioRecord };

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string | null;
  read_at: string | null;
  created_at: string;
  data: Record<string, unknown> | null;
}

export async function getNotifications(userId: string): Promise<Notification[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) return DEMO_NOTIFICATIONS;

  const { data } = await supabase
    .from("notifications")
    .select("id,type,title,body,read_at,created_at,data")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(30)
    .returns<NotificationRow[]>();

  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body || "",
    type: (row.type as Notification["type"]) || "system",
    createdAt: row.created_at,
    read: Boolean(row.read_at),
    href: (row.data?.href as string | undefined) || undefined,
  }));
}

interface CreditNoteRow {
  id: string;
  studio_id: string;
  invoice_id: string;
  number: string;
  amount: number;
  reason: string | null;
  issued_at: string;
  created_at: string;
}

export async function getCreditNotes(studioId: string, invoiceId: string): Promise<import("@/lib/types").CreditNote[]> {
  const supabase = await getSupabaseServer();
  if (!supabase) return [];
  const { data } = await supabase
    .from("credit_notes")
    .select("*")
    .eq("studio_id", studioId)
    .eq("invoice_id", invoiceId)
    .order("created_at", { ascending: false })
    .returns<CreditNoteRow[]>();
  return (data ?? []).map((row) => ({
    id: row.id,
    studioId: row.studio_id,
    invoiceId: row.invoice_id,
    number: row.number,
    amount: Number(row.amount),
    reason: row.reason ?? undefined,
    issuedAt: row.issued_at,
    createdAt: row.created_at,
  }));
}
