import type { Metadata } from "next";
import Link from "next/link";
import { searchStudios } from "@/lib/marketplace";
import { PhotographerCard } from "@/components/marketplace/photographer-card";
import { absoluteUrl } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const { city } = await params;
  const label = decodeURIComponent(city);
  return {
    title: `Photographers in ${label}`,
    description: `Find verified wedding, portrait and commercial photographers in ${label}. Compare packages, portfolios and reviews.`,
    alternates: { canonical: absoluteUrl(`/photographers/city/${city}`) },
  };
}

export default async function CityLandingPage({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  const label = decodeURIComponent(city);
  const { studios } = await searchStudios({ city: label, page: 1 });

  return (
    <div className="site-container py-12">
      <p className="eyebrow">City guide</p>
      <h1 className="mt-2 font-display text-4xl md:text-5xl">Photographers in {label}</h1>
      <p className="mt-2 text-sm text-muted">{studios.length} studios · verified profiles and transparent packages.</p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {studios.map((studio, i) => <PhotographerCard key={studio.id} studio={studio} priority={i < 3} />)}
      </div>
      {!studios.length ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">
          No studios listed in {label} yet. <Link href="/photographers" className="text-clay link-underline">Browse everyone</Link>.
        </div>
      ) : null}
    </div>
  );
}
