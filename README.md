# PhotoShoto Marketplace

The marketplace, portfolio-website platform and business operating system for
photographers. This app is **standalone** — the sibling `Bill2CRM Web App/`
folder is reference only and is never modified.

Roadmap: `../PHOTOSHOTO_BUILD_PLAN.md` · Activity log: `../ACTIVITY_LOG.md`

## Stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- Tailwind CSS v4 design system (paper/ink/clay)
- Supabase: Postgres + RLS, Auth, Storage
- Vitest for the billing engine

## Getting started

```bash
npm install
cp .env.example .env.local   # add your new Supabase project's keys
npm run dev
```

Open http://localhost:3000. **Without Supabase keys the app runs in demo mode**:
every page renders with sample studio data and forms explain what needs
connecting. With keys set, RLS-protected real data flows through.

**One-click demo login:** the login and signup pages have an "Enter the demo
studio" button. Without Supabase it opens the sample studio directly; with
Supabase it signs in the seeded demo account (`aarohi@photoshoto.demo` /
`DemoPass123!` — created by `supabase/seed.sql`).

## Database setup (new Supabase project)

1. Create a project at supabase.com (do **not** reuse the Bill2CRM project).
2. Run the migrations in order in the SQL editor, or `supabase link` + `supabase db push`:
   - `supabase/migrations/0001_foundation.sql`
   - `supabase/migrations/0002_catalog_crm.sql`
   - `supabase/migrations/0003_billing_documents.sql`
   - `supabase/migrations/0004_portfolio_sites_galleries.sql`
   - `supabase/migrations/0005_platform_public_api.sql`
3. Optionally seed demo studios: `supabase/seed.sql` (demo login password `DemoPass123!`).
4. Copy the project URL + anon key into `.env.local`; add the service-role key
   server-side only (`SUPABASE_SERVICE_ROLE_KEY`).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Local dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Billing engine unit tests |

### Security / RLS tests

The hardening suite runs only against a disposable Supabase project (local or
staging) with the migrations applied:

```bash
SUPABASE_TEST_URL=... \
SUPABASE_TEST_ANON_KEY=... \
SUPABASE_TEST_SERVICE_ROLE_KEY=... \
npm test
```

Without those variables it is skipped. It proves that users cannot promote
themselves to admin, self-activate/verify studios, verify domains, or mark
invoices paid without a payment.

## Surfaces

| Route | What it is |
|---|---|
| `/` | Marketplace home with featured studios |
| `/photographers` | Search + filters (city, genre, date, budget) |
| `/photographers/[slug]` | Public photographer profile + inquiry form |
| `/site/[slug]` | Photographer's published website (also served on `<slug>.photoshoto.com` via `proxy.ts`) |
| `/login`, `/signup`, `/onboarding` | Auth and studio creation |
| `/studio` | Dashboard, inquiries (kanban + convert), projects, clients, calendar, billing (milestone schedules), packages, portfolio, website builder, settings |
| `/api/inquiries` | Public inquiry intake (rate-limited, Zod-validated) |

## Billing engine

`src/lib/billing/` — milestone templates for photography (wedding 30/40/30,
50/50, portrait, commercial, full-on-booking, custom), triggers anchored to
contract/event/delivery dates, GST with inclusive/exclusive prices and
CGST/SGST/IGST split, FY invoice numbering, and unit tests in `tests/`.

## Domains

`src/proxy.ts` rewrites `<slug>.photoshoto.com` (and verified custom domains,
resolved via the `resolve_domain` Postgres RPC) to `/site/[slug]`. Local test:
`aarohi-sen.localhost:3000`.
