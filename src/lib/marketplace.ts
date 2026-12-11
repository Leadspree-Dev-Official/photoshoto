import { DEMO_STUDIOS } from "@/lib/demo";
import { getSupabaseServer } from "@/lib/supabase/server";
import type { Genre, Package, PortfolioImage, Review } from "@/lib/types";

export interface StudioCard {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  city: string;
  country: string;
  genres: string[];
  service_areas: string[];
  languages: string[];
  rating: number;
  review_count: number;
  response_minutes: number | null;
  instant_book: boolean;
  travel_worldwide: boolean;
  verification: string;
  featured: boolean;
  cover_url: string;
  starting_price: number;
  years_experience: number;
  team_size: number;
}

export interface SearchFilters {
  query?: string;
  city?: string;
  genre?: string;
  minRating?: string;
  minPrice?: string;
  maxPrice?: string;
  availableOn?: string;
  sort?: string;
  page?: number;
}

const PAGE_SIZE = 24;

function demoCards(): StudioCard[] {
  return DEMO_STUDIOS.map((studio) => ({
    id: studio.id,
    slug: studio.slug,
    name: studio.name,
    tagline: studio.tagline,
    city: studio.city,
    country: studio.country,
    genres: studio.genres,
    service_areas: studio.serviceAreas,
    languages: studio.languages,
    rating: studio.rating,
    review_count: studio.reviewCount,
    response_minutes: studio.responseMinutes,
    instant_book: studio.instantBook,
    travel_worldwide: studio.travelWorldwide,
    verification: studio.verification,
    featured: studio.featured,
    cover_url: studio.coverUrl,
    starting_price: studio.startingPrice,
    years_experience: studio.yearsExperience,
    team_size: studio.teamSize,
  }));
}

function applyDemoFilters(cards: StudioCard[], filters: SearchFilters): StudioCard[] {
  let result = [...cards];

  if (filters.city) {
    const city = filters.city.toLowerCase();
    result = result.filter(
      (studio) =>
        studio.city.toLowerCase() === city ||
        studio.service_areas.some((area) => area.toLowerCase() === city),
    );
  }
  if (filters.genre) {
    result = result.filter((studio) => studio.genres.includes(filters.genre!));
  }
  if (filters.minRating) {
    result = result.filter((studio) => studio.rating >= Number(filters.minRating));
  }
  if (filters.minPrice) {
    result = result.filter((studio) => studio.starting_price >= Number(filters.minPrice));
  }
  if (filters.maxPrice) {
    result = result.filter((studio) => studio.starting_price <= Number(filters.maxPrice));
  }
  if (filters.query) {
    const needle = filters.query.toLowerCase();
    result = result.filter(
      (studio) =>
        studio.name.toLowerCase().includes(needle) ||
        studio.tagline.toLowerCase().includes(needle) ||
        studio.city.toLowerCase().includes(needle),
    );
  }

  const sort = filters.sort || "featured";
  result.sort((a, b) => {
    if (sort === "price_low") return a.starting_price - b.starting_price;
    if (sort === "price_high") return b.starting_price - a.starting_price;
    if (sort === "rating") return b.rating - a.rating || b.review_count - a.review_count;
    if (sort === "newest") return b.years_experience - a.years_experience;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (b.rating !== a.rating) return b.rating - a.rating;
    return b.review_count - a.review_count;
  });

  const page = Math.max(1, filters.page ?? 1);
  const start = (page - 1) * PAGE_SIZE;
  return result.slice(start, start + PAGE_SIZE);
}

export async function searchStudios(
  filters: SearchFilters,
): Promise<{ studios: StudioCard[]; source: "live" | "demo" }> {
  const supabase = await getSupabaseServer();

  if (supabase) {
    const page = Math.max(0, (filters.page ?? 1) - 1);
    const { data, error } = await supabase.rpc("search_photographers", {
      p_query: filters.query || null,
      p_city: filters.city || null,
      p_genre: filters.genre || null,
      p_min_rating: filters.minRating ? Number(filters.minRating) : null,
      p_min_price: filters.minPrice ? Number(filters.minPrice) : null,
      p_max_price: filters.maxPrice ? Number(filters.maxPrice) : null,
      p_available_on: filters.availableOn || null,
      p_limit: PAGE_SIZE,
      p_offset: page * PAGE_SIZE,
    });

    if (!error && data) {
      return { studios: data as StudioCard[], source: "live" };
    }
  }

  return { studios: applyDemoFilters(demoCards(), filters), source: "demo" };
}

export interface PublicStudioProfile {
  studio: {
    id: string;
    slug: string;
    name: string;
    city: string;
    [key: string]: unknown;
  };
  packages: Package[];
  portfolio: PortfolioImage[];
  reviews: Review[];
}

interface PublicStudioRpc {
  studio: Record<string, unknown>;
  packages: Record<string, unknown>[];
  portfolio: Record<string, unknown>[];
  collections: Record<string, unknown>[];
  reviews: Record<string, unknown>[];
}

function demoProfile(slug: string): PublicStudioProfile | null {
  const studio = DEMO_STUDIOS.find((item) => item.slug === slug);
  if (!studio) return null;
  return {
    studio: {
      id: studio.id,
      slug: studio.slug,
      name: studio.name,
      tagline: studio.tagline,
      bio: studio.bio,
      city: studio.city,
      country: studio.country,
      genres: studio.genres,
      languages: studio.languages,
      years_experience: studio.yearsExperience,
      team_size: studio.teamSize,
      rating: studio.rating,
      review_count: studio.reviewCount,
      response_minutes: studio.responseMinutes,
      instant_book: studio.instantBook,
      travel_worldwide: studio.travelWorldwide,
      verification: studio.verification,
      cover_url: studio.coverUrl,
    },
    packages: studio.packages,
    portfolio: studio.portfolio,
    reviews: studio.reviews,
  };
}

export async function getStudioProfile(
  slug: string,
): Promise<PublicStudioProfile | null> {
  const supabase = await getSupabaseServer();

  if (supabase) {
    const { data, error } = await supabase.rpc("get_public_studio", {
      p_slug: slug,
    });

    if (!error && data) {
      const payload = data as PublicStudioRpc;
      return {
        studio: payload.studio as PublicStudioProfile["studio"],
        packages: payload.packages.map(
          (pkg) =>
            ({
              id: String(pkg.id),
              studioId: String(pkg.studio_id ?? ""),
              name: String(pkg.name),
              genre: String(pkg.genre) as Genre,
              description: String(pkg.description ?? ""),
              price: Number(pkg.base_price ?? 0),
              currency: String(pkg.currency ?? "INR"),
              durationHours: Number(pkg.duration_hours ?? 0),
              deliverables: Array.isArray(pkg.deliverables)
                ? (pkg.deliverables as string[])
                : [],
              includesSecondShooter: Boolean(pkg.includes_second_shooter),
              travelIncluded: Boolean(pkg.travel_included),
            }) satisfies Package,
        ),
        portfolio: payload.portfolio.map(
          (asset) =>
            ({
              id: String(asset.id),
              url: String(asset.url),
              thumbUrl: asset.thumb_url ? String(asset.thumb_url) : undefined,
              alt: String(asset.alt_text ?? "Portfolio image"),
              caption: asset.caption ? String(asset.caption) : undefined,
              collection: asset.collection_id ? String(asset.collection_id) : undefined,
            }) satisfies PortfolioImage,
        ),
        reviews: payload.reviews.map(
          (review) =>
            ({
              id: String(review.id),
              studioId: String(review.studio_id ?? ""),
              clientName: String(review.client_name),
              rating: Number(review.rating),
              title: String(review.title ?? ""),
              body: String(review.body ?? ""),
              event: String(review.event ?? ""),
              date: String(review.created_at ?? ""),
              verified: Boolean(review.verified),
            }) satisfies Review,
        ),
      };
    }
  }

  return demoProfile(slug);
}

export function demoCities(): string[] {
  return Array.from(new Set(DEMO_STUDIOS.map((studio) => studio.city))).sort();
}
