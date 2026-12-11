import type { Metadata } from "next";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { searchStudios, demoCities } from "@/lib/marketplace";
import { GENRES } from "@/lib/types";
import { PhotographerCard } from "@/components/marketplace/photographer-card";
import { Select } from "@/components/ui/field";

export const metadata: Metadata = {
  title: "Discover photographers",
  description:
    "Search verified wedding, portrait, commercial and destination photographers by city, genre, date and budget.",
};

const BUDGETS = [
  { value: "", label: "Any budget" },
  { value: "15000", label: "₹15k and above" },
  { value: "50000", label: "₹50k and above" },
  { value: "100000", label: "₹1L and above" },
  { value: "200000", label: "₹2L and above" },
];

const MAX_BUDGETS = [
  { value: "", label: "No upper limit" },
  { value: "25000", label: "Up to ₹25k" },
  { value: "75000", label: "Up to ₹75k" },
  { value: "150000", label: "Up to ₹1.5L" },
  { value: "300000", label: "Up to ₹3L" },
];

export default async function PhotographersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const filters = {
    query: params.q,
    city: params.city,
    genre: params.genre,
    minRating: params.rating,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    availableOn: params.date,
    sort: params.sort || "featured",
    page: Number(params.page || 1),
  };

  const { studios, source } = await searchStudios(filters);
  const cities = demoCities();

  const activeGenre = GENRES.find((genre) => genre.value === filters.genre);

  return (
    <div className="site-container py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{source === "demo" ? "Sample studios" : "Live listings"}</p>
          <h1 className="mt-2 font-display text-4xl md:text-5xl">
            {activeGenre ? `${activeGenre.label} photographers` : "All photographers"}
            {filters.city ? ` in ${filters.city}` : ""}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {studios.length} studios
            {source === "demo"
              ? " · connect Supabase to search the live database"
              : ""}
          </p>
        </div>
      </div>

      <form
        className="mt-8 grid gap-3 rounded-2xl border border-line bg-[#fffdf8] p-4 md:grid-cols-[1.5fr_repeat(5,1fr)_auto]"
      >
        <input
          name="q"
          defaultValue={filters.query || ""}
          placeholder="Search studios, styles, cities…"
          className="h-11 rounded-xl border border-line bg-white px-3.5 text-sm outline-none placeholder:text-muted/70 focus:border-clay"
        />
        <input
          name="city"
          list="cities"
          defaultValue={filters.city || ""}
          placeholder="City"
          className="h-11 rounded-xl border border-line bg-white px-3.5 text-sm outline-none focus:border-clay"
        />
        <datalist id="cities">
          {cities.map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
        <Select name="genre" defaultValue={filters.genre || ""} className="h-11">
          <option value="">All genres</option>
          {GENRES.map((genre) => (
            <option key={genre.value} value={genre.value}>
              {genre.label}
            </option>
          ))}
        </Select>
        <input
          type="date"
          name="date"
          defaultValue={filters.availableOn || ""}
          className="h-11 rounded-xl border border-line bg-white px-3.5 text-sm outline-none focus:border-clay"
        />
        <Select name="minPrice" defaultValue={filters.minPrice || ""} className="h-11">
          {BUDGETS.map((budget) => (
            <option key={budget.value} value={budget.value}>
              {budget.label}
            </option>
          ))}
        </Select>
        <Select name="maxPrice" defaultValue={filters.maxPrice || ""} className="h-11">
          {MAX_BUDGETS.map((budget) => (
            <option key={budget.value} value={budget.value}>
              {budget.label}
            </option>
          ))}
        </Select>
        <button
          type="submit"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-sm font-medium text-paper transition hover:bg-ink-soft"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filter
        </button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        {GENRES.slice(0, 8).map((genre) => (
          <Link
            key={genre.value}
            href={`/photographers/genre/${genre.value}`}
            className={`rounded-full border px-4 py-1.5 text-xs transition ${
              filters.genre === genre.value
                ? "border-clay bg-clay text-white"
                : "border-line bg-white/70 text-ink-soft hover:border-clay/50"
            }`}
          >
            {genre.label}
          </Link>
        ))}
        {filters.genre || filters.city || filters.query ? (
          <Link
            href="/photographers"
            className="rounded-full border border-line bg-white/70 px-4 py-1.5 text-xs text-muted transition hover:border-clay/50"
          >
            Clear all
          </Link>
        ) : null}
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {studios.map((studio, index) => (
          <PhotographerCard key={studio.id} studio={studio} priority={index < 3} />
        ))}
      </div>

      <div className="mt-10 flex items-center justify-center gap-3">
        {filters.page > 1 ? (
          <Link href={`/photographers?${new URLSearchParams({ ...params as Record<string,string>, page: String(filters.page - 1) }).toString()}`} className="rounded-full border border-line bg-white px-5 py-2 text-sm hover:border-clay/50">Previous</Link>
        ) : null}
        <span className="text-xs text-muted">Page {filters.page}</span>
        {studios.length >= 24 ? (
          <Link href={`/photographers?${new URLSearchParams({ ...params as Record<string,string>, page: String(filters.page + 1) }).toString()}`} className="rounded-full border border-line bg-white px-5 py-2 text-sm hover:border-clay/50">Next</Link>
        ) : null}
      </div>

      {!studios.length ? (
        <div className="rounded-3xl border border-dashed border-line p-16 text-center">
          <p className="font-display text-3xl">No photographers match — yet.</p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            Try widening the budget or removing the date filter. New studios are
            verified and published every week.
          </p>
          <Link
            href="/photographers"
            className="mt-6 inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-medium text-paper transition hover:bg-ink-soft"
          >
            Show everyone
          </Link>
        </div>
      ) : null}
    </div>
  );
}