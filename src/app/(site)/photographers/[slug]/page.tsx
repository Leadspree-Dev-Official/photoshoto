import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  Clock3,
  Globe2,
  Languages,
  MapPin,
  Users,
  Zap,
} from "lucide-react";
import { getStudioProfile } from "@/lib/marketplace";
import { InquiryForm } from "@/components/marketplace/inquiry-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Stars } from "@/components/ui/stars";
import { formatCurrency } from "@/lib/utils";
import { absoluteUrl } from "@/lib/utils";

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function num(value: unknown, fallback = 0): number {
  return typeof value === "number" ? value : Number(value ?? fallback) || fallback;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getStudioProfile(slug);

  if (!profile) {
    return { title: "Photographer not found" };
  }

  const name = profile.studio.name;
  const tagline = str(profile.studio.tagline, `Photographer in ${profile.studio.city}`);

  return {
    title: `${name} — ${str(profile.studio.city)} Photographer`,
    description: tagline,
    alternates: { canonical: absoluteUrl(`/photographers/${slug}`) },
    openGraph: {
      title: name,
      description: tagline,
      images: [str(profile.studio.cover_url)],
    },
  };
}

export default async function PhotographerProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await getStudioProfile(slug);

  if (!profile) notFound();

  const studio = profile.studio;
  const genres = Array.isArray(studio.genres)
    ? (studio.genres as string[])
    : [];
  const serviceAreas = Array.isArray(studio.service_areas)
    ? (studio.service_areas as string[])
    : [];
  const languages = Array.isArray(studio.languages)
    ? (studio.languages as string[])
    : [];
  const cover = str(studio.cover_url);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: studio.name,
    description: str(studio.tagline),
    address: {
      "@type": "PostalAddress",
      addressLocality: studio.city,
      addressCountry: str(studio.country, "India"),
    },
    image: cover,
    priceRange: profile.packages.length
      ? `₹${Math.min(...profile.packages.map((pkg) => pkg.price))}+`
      : undefined,
    aggregateRating:
      num(studio.review_count) > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: num(studio.rating),
            reviewCount: num(studio.review_count),
          }
        : undefined,
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="relative h-[52vh] min-h-96 w-full">
        <Image
          src={cover}
          alt={`${studio.name} cover`}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/35 to-ink/25" />
        <div className="site-container absolute inset-x-0 bottom-10 z-10 text-paper">
          <div className="flex flex-wrap items-center gap-2">
            {str(studio.verification) === "verified" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-ink">
                <BadgeCheck className="h-3.5 w-3.5 text-sage" />
                Verified studio
              </span>
            ) : null}
            {studio.instant_book ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-clay px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-white">
                <Zap className="h-3 w-3" />
                Instant book
              </span>
            ) : null}
          </div>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] md:text-6xl">
            {studio.name}
          </h1>
          <p className="mt-3 max-w-2xl text-base text-paper/80">
            {str(studio.tagline)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-paper/75">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {studio.city}
              {serviceAreas.length
                ? ` · also ${serviceAreas.slice(0, 3).join(", ")}`
                : ""}
            </span>
            <span className="inline-flex items-center gap-2">
              <Stars rating={num(studio.rating)} count={num(studio.review_count)} />
            </span>
            {studio.response_minutes ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-4 w-4" />
                replies in ~{num(studio.response_minutes)} min
              </span>
            ) : null}
          </div>
        </div>
      </section>

      <div className="site-container grid gap-10 py-14 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-14">
          <section className="space-y-4">
            <p className="eyebrow">About</p>
            <h2 className="font-display text-3xl">
              {str(studio.owner_name) ? `Meet ${str(studio.owner_name)}` : "The studio"}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-soft">
              {str(studio.bio, str(studio.tagline))}
            </p>
            <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted">
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4 text-clay" />
                {num(studio.team_size, 1)} on the team
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-clay" />
                {num(studio.years_experience)} years photographing
              </span>
              {studio.travel_worldwide ? (
                <span className="inline-flex items-center gap-2">
                  <Globe2 className="h-4 w-4 text-clay" />
                  Travels worldwide
                </span>
              ) : null}
              {languages.length ? (
                <span className="inline-flex items-center gap-2">
                  <Languages className="h-4 w-4 text-clay" />
                  {languages.join(", ")}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {genres.map((genre) => (
                <Badge key={genre} tone="clay">
                  {genre.replace("_", " ")}
                </Badge>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            <div className="flex items-end justify-between">
              <div>
                <p className="eyebrow">Packages</p>
                <h2 className="mt-2 font-display text-3xl">Real prices, real deliverables</h2>
              </div>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {profile.packages.map((pkg) => (
                <Card key={pkg.id} className={pkg.popular ? "border-clay/50" : ""}>
                  <CardBody className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-2xl">{pkg.name}</h3>
                        <p className="mt-1 text-xs uppercase tracking-[0.14em] text-muted">
                          {pkg.genre.replace("_", " ")} · {pkg.durationHours}h
                        </p>
                      </div>
                      {pkg.popular ? <Badge tone="clay">Popular</Badge> : null}
                    </div>
                    <p className="text-sm leading-relaxed text-ink-soft">
                      {pkg.description}
                    </p>
                    <p className="font-display text-3xl">{formatCurrency(pkg.price)}</p>
                    <ul className="space-y-1.5 border-t border-line pt-3 text-xs text-ink-soft">
                      {pkg.deliverables.map((deliverable) => (
                        <li key={deliverable}>· {deliverable}</li>
                      ))}
                    </ul>
                  </CardBody>
                </Card>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            <p className="eyebrow">Portfolio</p>
            <h2 className="font-display text-3xl">Recent work</h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {profile.portfolio.map((image, index) => (
                <div
                  key={image.id}
                  className={`relative overflow-hidden rounded-2xl border border-line ${
                    index % 5 === 0 ? "md:col-span-2 aspect-[16/10]" : "aspect-[4/5]"
                  }`}
                >
                  <Image
                    src={image.thumbUrl || image.url}
                    alt={image.alt}
                    fill
                    sizes="(max-width: 768px) 50vw, 33vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
            {!profile.portfolio.length ? (
              <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">
                This studio is still curating their public portfolio.
              </p>
            ) : null}
          </section>

          <section className="space-y-6">
            <p className="eyebrow">Reviews</p>
            <h2 className="font-display text-3xl">
              From verified shoots
            </h2>
            <div className="space-y-4">
              {profile.reviews.map((review) => (
                <Card key={review.id}>
                  <CardBody className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Stars rating={review.rating} />
                      <span className="text-xs text-muted">{review.event}</span>
                    </div>
                    <p className="font-display text-xl leading-snug">{review.title}</p>
                    <p className="text-sm leading-relaxed text-ink-soft">{review.body}</p>
                    <p className="text-xs text-muted">
                      — {review.clientName}
                      {review.verified ? " · verified booking" : ""}
                    </p>
                  </CardBody>
                </Card>
              ))}
              {!profile.reviews.length ? (
                <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">
                  No reviews yet — be the first to shoot with this studio.
                </p>
              ) : null}
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <Card>
            <CardBody className="space-y-5">
              <div>
                <p className="eyebrow">Start the conversation</p>
                <h2 className="mt-2 font-display text-2xl">
                  Ask about your date
                </h2>
                {profile.packages.length ? (
                  <p className="mt-1 text-xs text-muted">
                    Packages from {formatCurrency(
                      Math.min(...profile.packages.map((pkg) => pkg.price)),
                    )}
                  </p>
                ) : null}
              </div>
              <InquiryForm
                studioSlug={studio.slug}
                studioName={studio.name}
                defaultGenre={genres[0]}
              />
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
