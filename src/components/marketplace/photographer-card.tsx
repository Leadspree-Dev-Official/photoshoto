import Link from "next/link";
import Image from "next/image";
import { BadgeCheck, MapPin, Zap } from "lucide-react";
import { Stars } from "@/components/ui/stars";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { StudioCard } from "@/lib/marketplace";

export function PhotographerCard({
  studio,
  priority = false,
}: {
  studio: StudioCard;
  priority?: boolean;
}) {
  return (
    <Link
      href={`/photographers/${studio.slug}`}
      className="group block overflow-hidden rounded-3xl border border-line bg-[#fffdf8] transition hover:border-clay/50 hover:shadow-[0_10px_40px_-20px_rgba(22,19,17,0.35)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={studio.cover_url}
          alt={`${studio.name} — ${studio.genres.join(", ")} photographer in ${studio.city}`}
          fill
          priority={priority}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition duration-700 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/70 to-transparent" />
        <div className="absolute left-3 top-3 flex gap-2">
          {studio.verification === "verified" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-ink">
              <BadgeCheck className="h-3 w-3 text-sage" />
              Verified
            </span>
          ) : null}
          {studio.featured ? (
            <span className="rounded-full bg-clay px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-white">
              Featured
            </span>
          ) : null}
        </div>
        {studio.instant_book ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-ink">
            <Zap className="h-3 w-3 text-clay" />
            Instant book
          </span>
        ) : null}
        <div className="absolute bottom-3 left-3 text-paper">
          <Stars rating={studio.rating} count={studio.review_count} />
        </div>
      </div>

      <div className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl leading-tight">{studio.name}</h3>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
              <MapPin className="h-3 w-3" />
              {studio.city}
              {studio.travel_worldwide ? " · travels worldwide" : ""}
            </p>
          </div>
        </div>
        <p className="line-clamp-2 text-sm leading-relaxed text-ink-soft">
          {studio.tagline}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {studio.genres.slice(0, 3).map((genre) => (
            <Badge key={genre} tone="neutral">
              {genre.replace("_", " ")}
            </Badge>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-line pt-3">
          <span className="text-xs text-muted">
            {studio.years_experience}+ yrs · {studio.team_size}{" "}
            {studio.team_size === 1 ? "person" : "people"}
          </span>
          <p className="text-sm">
            <span className="text-xs text-muted">from </span>
            <span className="font-medium">{formatCurrency(studio.starting_price)}</span>
          </p>
        </div>
      </div>
    </Link>
  );
}

export function PhotographerCardSkeleton() {
  return (
    <div
      className={cn(
        "aspect-[4/3] animate-pulse rounded-3xl border border-line bg-paper-deep/60",
      )}
    />
  );
}
