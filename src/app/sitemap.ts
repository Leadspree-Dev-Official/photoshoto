import type { MetadataRoute } from "next";
import { DEMO_STUDIOS } from "@/lib/demo";
import { GENRES } from "@/lib/types";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const now = new Date();

  const staticPaths = ["/", "/photographers", "/login", "/signup"];
  const cities = Array.from(new Set(DEMO_STUDIOS.map((s) => s.city)));

  return [
    ...staticPaths.map((path) => ({
      url: `${base}${path}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: path === "/" ? 1 : 0.7,
    })),
    ...DEMO_STUDIOS.flatMap((studio) => [
      {
        url: `${base}/photographers/${studio.slug}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      },
      {
        url: `${base}/site/${studio.slug}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      },
    ]),
    ...cities.map((city) => ({
      url: `${base}/photographers/city/${encodeURIComponent(city)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...GENRES.map((genre) => ({
      url: `${base}/photographers/genre/${genre.value}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
