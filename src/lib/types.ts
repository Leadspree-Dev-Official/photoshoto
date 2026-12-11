export type Genre =
  | "wedding"
  | "portrait"
  | "commercial"
  | "event"
  | "newborn"
  | "fashion"
  | "real_estate"
  | "travel"
  | "product"
  | "documentary";

export const GENRES: { value: Genre; label: string; blurb: string }[] = [
  { value: "wedding", label: "Weddings", blurb: "Editorial, candid and destination celebrations" },
  { value: "portrait", label: "Portraits", blurb: "People, families and personal brands" },
  { value: "commercial", label: "Commercial", blurb: "Brand campaigns, advertising and lookbooks" },
  { value: "event", label: "Events", blurb: "Conferences, concerts and private gatherings" },
  { value: "newborn", label: "Newborn & Family", blurb: "Soft, patient sessions at home or studio" },
  { value: "fashion", label: "Fashion", blurb: "Editorial, runway and campaign imagery" },
  { value: "real_estate", label: "Real Estate", blurb: "Architecture, interiors and property tours" },
  { value: "travel", label: "Travel", blurb: "Destination stories and hospitality" },
  { value: "product", label: "Product", blurb: "E-commerce, still life and packshots" },
  { value: "documentary", label: "Documentary", blurb: "Reportage, culture and long-form stories" },
];

export type StudioStatus = "draft" | "pending_review" | "active" | "suspended";
export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export interface Studio {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  bio: string;
  ownerName: string;
  email: string;
  phone: string;
  whatsapp?: string;
  city: string;
  state?: string;
  country: string;
  serviceAreas: string[];
  genres: Genre[];
  languages: string[];
  yearsExperience: number;
  teamSize: number;
  currency: string;
  timezone: string;
  status: StudioStatus;
  verification: VerificationStatus;
  rating: number;
  reviewCount: number;
  responseMinutes: number;
  instantBook: boolean;
  travelWorldwide: boolean;
  featured: boolean;
  startingPrice: number;
  logoUrl?: string;
  coverUrl: string;
  portfolio: PortfolioImage[];
  packages: Package[];
  reviews: Review[];
  websiteTemplateId?: string;
  createdAt: string;
}

export interface PortfolioImage {
  id: string;
  url: string;
  thumbUrl?: string;
  alt: string;
  caption?: string;
  collection?: string;
  width?: number;
  height?: number;
}

export interface PackageAddon {
  name: string;
  price: number;
  description?: string;
}

export interface Package {
  id: string;
  studioId: string;
  name: string;
  genre: Genre;
  description: string;
  price: number;
  currency: string;
  durationHours: number;
  deliverables: string[];
  includesSecondShooter: boolean;
  travelIncluded: boolean;
  addons?: PackageAddon[];
  popular?: boolean;
}

export interface Review {
  id: string;
  studioId: string;
  clientName: string;
  rating: number;
  title: string;
  body: string;
  event: string;
  date: string;
  verified: boolean;
}

export type InquiryStatus =
  | "new"
  | "contacted"
  | "consult_scheduled"
  | "proposal_sent"
  | "won"
  | "lost"
  | "archived";

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  genre: Genre;
  eventDate?: string;
  eventCity?: string;
  venue?: string;
  budgetMin?: number;
  budgetMax?: number;
  message: string;
  source: "marketplace" | "website" | "direct" | "referral";
  status: InquiryStatus;
  createdAt: string;
  respondedAt?: string;
  studioId: string;
}

export type ProjectStatus =
  | "inquiry"
  | "consultation"
  | "proposal"
  | "booked"
  | "pre_shoot"
  | "shoot_day"
  | "editing"
  | "delivery"
  | "completed"
  | "cancelled";

export interface Project {
  id: string;
  studioId: string;
  clientId?: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  title: string;
  genre: Genre;
  eventDate: string;
  eventEndDate?: string;
  venue: string;
  city: string;
  status: ProjectStatus;
  totalValue: number;
  amountPaid: number;
  currency: string;
  packageName: string;
  deliveryDue?: string;
  nextAction?: string;
  notes?: string;
  reviewToken?: string;
  reviewRequestedAt?: string;
  createdAt: string;
  archivedAt?: string;
}

export type MilestoneTrigger =
  | "contract_signed"
  | "days_before_event"
  | "event_day"
  | "delivery_due"
  | "fixed_date";

export type MilestoneStatus = "pending" | "due" | "paid" | "waived" | "cancelled";

export interface Milestone {
  id: string;
  name: string;
  amount: number;
  percentage: number;
  dueDate: string;
  trigger: MilestoneTrigger;
  offsetDays?: number;
  status: MilestoneStatus;
  nonRefundable: boolean;
  paidAt?: string;
}

export type InvoiceStatus =
  | "draft"
  | "sent"
  | "partially_paid"
  | "paid"
  | "overdue"
  | "void"
  | "refunded";

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  hsnSac?: string;
}

export interface Invoice {
  id: string;
  number: string;
  studioId: string;
  projectId?: string;
  clientId?: string;
  clientName: string;
  clientEmail: string;
  clientAddress?: string;
  clientState?: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  items: InvoiceLineItem[];
  discountType: "percent" | "flat";
  discountValue: number;
  taxType: "GST" | "VAT" | "Tax";
  taxInclusive: boolean;
  isInterstate?: boolean;
  cgst?: number;
  sgst?: number;
  igst?: number;
  placeOfSupply?: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  status: InvoiceStatus;
  notes?: string;
  terms?: string;
  milestones: Milestone[];
  publicToken?: string;
  templateId: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  studioId: string;
  projectId?: string;
  category: string;
  vendor: string;
  description: string;
  amount: number;
  currency: string;
  date: string;
  billable: boolean;
  receiptUrl?: string;
}

export interface CreditNote {
  id: string;
  studioId: string;
  invoiceId: string;
  number: string;
  amount: number;
  reason?: string;
  issuedAt: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  studioId: string;
  invoiceId: string;
  milestoneId?: string;
  amount: number;
  currency: string;
  method: string;
  status: string;
  reference?: string;
  notes?: string;
  paidAt: string;
  createdAt: string;
}

export interface Client {
  id: string;
  studioId: string;
  name: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  country: string;
  company?: string;
  gstin?: string;
  notes?: string;
  tags: string[];
  source: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface ClientNote {
  id: string;
  studioId: string;
  clientId: string;
  body: string;
  createdBy?: string;
  createdAt: string;
}

export type ProposalStatus = "draft" | "sent" | "accepted" | "declined" | "expired";
export interface Proposal {
  id: string;
  studioId: string;
  projectId?: string;
  title: string;
  clientName: string;
  clientEmail: string;
  issueDate: string;
  validUntil?: string;
  summary?: string;
  sections: { id: string; title: string; content: string }[];
  items: InvoiceLineItem[];
  totalAmount: number;
  currency: string;
  status: ProposalStatus;
  publicToken?: string;
  createdAt: string;
}

export type ContractStatus = "draft" | "sent" | "signed" | "declined" | "void";
export interface Contract {
  id: string;
  studioId: string;
  projectId?: string;
  title: string;
  clientName: string;
  clientEmail: string;
  body: string;
  status: ContractStatus;
  publicToken?: string;
  documentHash?: string;
  signedAt?: string;
  signerName?: string;
  auditTrail?: { at: string; action: string; ip?: string; userAgent?: string }[];
  createdAt: string;
}

export interface DashboardMetric {
  label: string;
  value: string;
  change?: string;
  tone?: "up" | "down" | "neutral";
  hint?: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  type: "inquiry" | "payment" | "delivery" | "system" | "review";
  createdAt: string;
  read: boolean;
  href?: string;
}

/* ---------------------------------------------------------------- website */

export type WebsiteSectionType =
  | "hero"
  | "intro"
  | "portfolio"
  | "collections"
  | "packages"
  | "about"
  | "process"
  | "testimonials"
  | "faq"
  | "inquiry"
  | "availability"
  | "journal"
  | "footer";

export interface WebsiteSection {
  id: string;
  type: WebsiteSectionType;
  title: string;
  enabled: boolean;
  order: number;
  content?: Record<string, string>;
}

export interface WebsiteConfig {
  enabled: boolean;
  subdomain: string;
  customDomain?: string;
  templateId: string;
  theme: {
    paper: string;
    ink: string;
    accent: string;
    font: "editorial" | "modern" | "minimal" | "bold";
  };
  brand: {
    name: string;
    logoUrl?: string;
    tagline: string;
    description: string;
  };
  hero: {
    imageUrl: string;
    eyebrow: string;
    headline: string;
    subheadline: string;
    layout: "full" | "split" | "centered";
    overlay: number;
  };
  sections: WebsiteSection[];
  seo: {
    title: string;
    description: string;
    ogImage?: string;
  };
  contact: {
    email: string;
    phone: string;
    whatsapp?: string;
    city: string;
  };
  socials: Record<string, string>;
}

export type WebsiteFont = "editorial" | "modern" | "minimal" | "bold";

export interface WebsiteTemplate {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  tagline: string;
  description: string;
  previewImageUrl: string;
  palette: [string, string, string];
  font: WebsiteFont;
  heroLayout: "full" | "split" | "centered";
  sections: WebsiteSectionType[];
  sample: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    about: string;
  };
}

export interface ClientGallery {
  id: string;
  studioId: string;
  projectId?: string;
  title: string;
  clientName: string;
  status: "draft" | "delivered" | "expired" | "archived";
  imageCount: number;
  coverUrl: string;
  deliveredAt?: string;
  expiresAt?: string;
  downloads: number;
  password?: string;
}

export interface Plan {
  code: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  currency: string;
  blurb: string;
  portfolioLimit: number;
  storageGb: number;
  customDomain: boolean;
  teamMembers: number;
  featuredCredits: number;
  features: string[];
  popular?: boolean;
}
