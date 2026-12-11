import Link from "next/link";
import { ArrowRight, BadgeCheck, Camera, Clock3, ShieldCheck } from "lucide-react";
import { searchStudios } from "@/lib/marketplace";
import { PLANS } from "@/lib/demo";
import { GENRES } from "@/lib/types";
import { PhotographerCard } from "@/components/marketplace/photographer-card";
import { Stars } from "@/components/ui/stars";
import { formatCurrency } from "@/lib/utils";

export default async function HomePage() {
  const { studios } = await searchStudios({});
  const featured = studios.slice(0, 6);

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "url(https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=2000&q=80)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/45 to-ink/80" />
        <div className="site-container relative z-10 flex flex-col items-center gap-8 py-28 text-center text-paper md:py-36">
          <p className="eyebrow text-paper/70">The photography marketplace</p>
          <h1 className="max-w-3xl font-display text-5xl leading-[1.05] md:text-7xl">
            Find the photographer who will tell your story.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-paper/75">
            Verified wedding, portrait and commercial photographers across India
            — with real packages, real availability and reviews from real shoots.
          </p>

          <form
            action="/photographers"
            className="flex w-full max-w-2xl flex-col gap-3 rounded-2xl bg-paper/95 p-3 text-ink shadow-2xl sm:flex-row"
          >
            <input
              name="city"
              placeholder="Where? Mumbai, Udaipur, Goa…"
              className="h-12 flex-1 rounded-xl border border-line bg-white px-4 text-sm outline-none placeholder:text-muted/70 focus:border-clay"
            />
            <select
              name="genre"
              defaultValue=""
              className="h-12 rounded-xl border border-line bg-white px-4 text-sm outline-none focus:border-clay"
            >
              <option value="">All genres</option>
              {GENRES.map((genre) => (
                <option key={genre.value} value={genre.value}>
                  {genre.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="h-12 rounded-xl bg-clay px-6 text-sm font-medium text-white transition hover:bg-clay-deep"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-paper/70">
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="h-3.5 w-3.5" /> Verified studios
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" /> Contracts and milestone payments
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-3.5 w-3.5" /> Fast responses
            </span>
          </div>
        </div>
      </section>

      <section className="site-container py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Featured studios</p>
            <h2 className="mt-2 font-display text-4xl">Photographers we trust</h2>
          </div>
          <Link
            href="/photographers"
            className="inline-flex items-center gap-2 text-sm font-medium text-clay link-underline"
          >
            Browse all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((studio) => (
            <PhotographerCard key={studio.id} studio={studio} />
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-[#fffdf8] py-16">
        <div className="site-container">
          <p className="eyebrow">Browse by craft</p>
          <h2 className="mt-2 font-display text-4xl">Every kind of photographer</h2>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {GENRES.map((genre) => (
              <Link
                key={genre.value}
                href={`/photographers?genre=${genre.value}`}
                className="group rounded-2xl border border-line bg-white/70 p-5 transition hover:border-clay/50"
              >
                <Camera className="h-4 w-4 text-clay" />
                <p className="mt-3 font-display text-xl">{genre.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {genre.blurb}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="site-container grid gap-12 py-20 lg:grid-cols-2">
        <div className="space-y-6">
          <p className="eyebrow">How it works</p>
          <h2 className="font-display text-4xl leading-tight">
            From first message to final gallery, in one calm place.
          </h2>
          <ol className="space-y-5">
            {[
              {
                title: "Find and shortlist",
                body: "Filter by city, genre, date and budget. Every listing shows real packages and reviews from verified shoots.",
              },
              {
                title: "Talk to the photographer",
                body: "Send an inquiry with your date, venue and budget. It lands in their studio inbox and they reply — usually within hours.",
              },
              {
                title: "Book with confidence",
                body: "Accept a proposal, sign a contract and pay a secure retainer. The rest follows photography milestones tied to your event.",
              },
              {
                title: "Receive your gallery",
                body: "Your private gallery arrives on the promised date, with downloads, print options and a way to say thank you.",
              },
            ].map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-clay/40 font-display text-lg text-clay">
                  {index + 1}
                </span>
                <div>
                  <p className="font-display text-xl">{step.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-6 rounded-3xl border border-line bg-[#fffdf8] p-8">
          <p className="eyebrow">For photographers</p>
          <h2 className="font-display text-4xl leading-tight">
            Your business, finally in one place.
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            PhotoShoto is not just a listing. It is the operating system behind
            your studio: inquiries, proposals, contracts, milestone billing,
            galleries and your own website.
          </p>
          <ul className="space-y-3">
            {[
              "Milestone billing built around shoot dates",
              "Contracts with e-sign and audit trail",
              "Private client galleries and proofing",
              "Your own website on photoshoto.com or your domain",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-ink-soft">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-clay" />
                {item}
              </li>
            ))}
          </ul>

          <div className="grid gap-3 sm:grid-cols-2">
            {PLANS.map((plan) => (
              <div
                key={plan.code}
                className={`rounded-2xl border p-4 ${
                  plan.popular ? "border-clay/50 bg-clay/5" : "border-line bg-white/70"
                }`}
              >
                <div className="flex items-baseline justify-between">
                  <p className="font-display text-xl">{plan.name}</p>
                  <p className="text-xs text-muted">
                    {plan.priceMonthly === 0
                      ? "Free"
                      : `${formatCurrency(plan.priceMonthly)}/mo`}
                  </p>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  {plan.blurb}
                </p>
              </div>
            ))}
          </div>

          <Link
            href="/signup"
            className="inline-flex h-12 items-center justify-center rounded-full bg-ink px-7 text-sm font-medium text-paper transition hover:bg-ink-soft"
          >
            Open your studio — free
          </Link>
        </div>
      </section>

      <section className="border-t border-line bg-ink py-20 text-paper">
        <div className="site-container grid gap-10 md:grid-cols-3">
          {[
            {
              quote:
                "The milestone schedule matched our payment plan exactly. No spreadsheets, no awkward reminders.",
              name: "Aarohi Sen",
              studio: "Wedding photographer, Mumbai",
              rating: 4.9,
            },
            {
              quote:
                "I stopped paying for five subscriptions. Inquiries, contracts, galleries and my website all live here.",
              name: "Meera Iyer",
              studio: "Portrait photographer, Bengaluru",
              rating: 5.0,
            },
            {
              quote:
                "Commercial clients get GST invoices with correct CGST/SGST splits. My CA is happy.",
              name: "Rohan Dutta",
              studio: "Commercial studio, Kolkata",
              rating: 4.7,
            },
          ].map((testimonial) => (
            <figure key={testimonial.name} className="space-y-4">
              <Stars rating={testimonial.rating} showValue={false} />
              <blockquote className="font-display text-2xl leading-snug">
                “{testimonial.quote}”
              </blockquote>
              <figcaption className="text-xs text-paper/60">
                {testimonial.name} — {testimonial.studio}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
