import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { resolveStudio } from "@/lib/studio-context";
import { getInvoices } from "@/lib/studio-data";
import { StudioPageHeader } from "@/components/studio/page-header";
import { buttonStyles } from "@/components/ui/button";
import { InvoiceEditForm } from "@/components/studio/invoice-edit-form";

export default async function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { studio, demoMode } = await resolveStudio();
  const invoices = await getInvoices(studio.id);
  const invoice = invoices.find((item) => item.id === id);
  if (!invoice) notFound();

  return (
    <div>
      <StudioPageHeader
        eyebrow={`Invoice ${invoice.number}`}
        title="Edit invoice"
        description={`${invoice.clientName} · issued ${invoice.issueDate}`}
        actions={<Link href={`/studio/billing/${invoice.id}`} className={buttonStyles({ variant: "ghost", size: "sm" })}><ArrowLeft className="h-4 w-4" /> Invoice</Link>}
      />
      <div className="px-6 py-8 md:px-10">
        <InvoiceEditForm invoice={invoice} demoMode={demoMode} />
      </div>
    </div>
  );
}
