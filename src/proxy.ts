import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/studio", "/onboarding", "/admin"];
const AUTH_PATHS = ["/login", "/signup"];
const RESERVED_SUBDOMAINS = new Set(["www", "app", "admin", "api", "studio"]);

function getHost(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    ""
  ).split(":")[0];
}

function subdomainFromHost(host: string, rootDomain: string): string | null {
  if (!host) return null;

  // Local development: aarohi-sen.localhost:3000 renders the photographer site.
  if (host.endsWith(".localhost")) {
    const label = host.replace(/\.localhost$/, "");
    return label.includes(".") ? null : label;
  }

  if (rootDomain && host.endsWith(`.${rootDomain}`)) {
    const label = host.slice(0, -1 * (rootDomain.length + 1));
    if (label.includes(".") || RESERVED_SUBDOMAINS.has(label)) return null;
    return label;
  }

  return null;
}

async function resolveCustomDomain(
  host: string,
): Promise<string | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  try {
    const response = await fetch(`${url}/rest/v1/rpc/resolve_domain`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify({ p_hostname: host }),
      cache: "no-store",
    });

    if (!response.ok) return null;
    const slug = (await response.json()) as string | null;
    return slug ?? null;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = getHost(request);
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "photoshoto.com";

  // Photographer subdomains and custom domains render the public site.
  const slug = subdomainFromHost(host, rootDomain) ?? (await resolveCustomDomain(host));
  if (slug && !pathname.startsWith("/site/")) {
    const url = request.nextUrl.clone();
    // Photographer sites are single-page by design; every path renders the site.
    url.pathname = `/site/${slug}`;
    url.search = "";
    return NextResponse.rewrite(url);
  }

  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  if (!supabaseConfigured) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  if (user && AUTH_PATHS.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/studio";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    // Everything except Next internals, API routes and static assets.
    "/((?!api/|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$).*)",
  ],
};
