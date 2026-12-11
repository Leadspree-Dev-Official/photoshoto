import type { Metadata } from "next";
import Link from "next/link";
import { searchStudios } from "@/lib/marketplace";
import { GENRES } from "@/lib/types";
import { PhotographerCard } from "@/components/marketplace/photographer-card";
import { absoluteUrl } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ genre: string }> }): Promise<Metadata> {
  const { genre } = await params;
  const found = GENRES.find((g) => g.value === genre);
  const label = found?.label ?? genre;
  return {
    title: `${label} photographers`,
    description: found?.blurb ?? `Find ${label} photographers with verified profiles and packages.`,
    alternates: { canonical: absoluteUrl(`/photographers/genre/${genre}`) },
  };
}

export default async function GenreLandingPage({ params }: { params: Promise<{ genre: string }> }) {
  const { genre } = await params;
  const found = GENRES.find((g) => g.value === genre);
  const label = found?.label ?? genre;
  const { studios } = await searchStudios({ genre, page: 1 });

  return (
    <div className="site-container py-12">
      <p className="eyebrow">Genre guide</p>
      <h1 className="mt-2 font-display text-4xl md:text-5xl">{label} photographers</h1>
      <p className="mt-2 text-sm text-muted">{found?.blurb ?? "Verified studios with transparent packages."}</p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {studios.map((studio, i) => <PhotographerCard key={studio.id} studio={studio} priority={i < 3} />)}
      </div>
      {!studios.length ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">
          No {label.toLowerCase()} studios listed yet. <Link href="/photographers" className="text-clay link-underline">Browse everyone</Link>.
        </div>
      ) : null}
    </div>
  );
}
