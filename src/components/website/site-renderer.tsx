import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import type { Package, PortfolioImage, Review, WebsiteConfig } from "@/lib/types";
import { visibleSections } from "@/lib/website/config";
import { InquiryForm } from "@/components/marketplace/inquiry-form";
import { Stars } from "@/components/ui/stars";
import { formatCurrency } from "@/lib/utils";

const FONT_CLASS: Record<WebsiteConfig["theme"]["font"], string> = {
  editorial: "font-display",
  modern: "font-sans",
  minimal: "font-sans tracking-tight",
  bold: "font-sans",
};

const PROCESS_STEPS = [
  {
    title: "A conversation",
    body: "We start with what you actually want to remember — not a shot list.",
  },
  {
    title: "A plan",
    body: "Timeline, locations, light and contingencies, agreed before the day.",
  },
  {
    title: "The shoot",
    body: "Calm direction when you need it, invisibility when you don't.",
  },
  {
    title: "The gallery",
    body: "Hand-edited images delivered in a private gallery, on the promised date.",
  },
];

const FAQS = [
  {
    q: "How do we book?",
    a: "Send an inquiry with your date and venue. If the date is open, you'll receive a proposal and contract. A retainer confirms the booking.",
  },
  {
    q: "How far in advance should we book?",
    a: "Most weddings book 6–12 months ahead. Portrait sessions are usually 3–6 weeks ahead, with last-minute dates occasionally available.",
  },
  {
    q: "When do we receive the photographs?",
    a: "A sneak peek arrives within a week. The full gallery is delivered within the timeline stated in your package, usually 4–6 weeks.",
  },
  {
    q: "Do you travel?",
    a: "Yes. Travel within India is quoted transparently in the proposal, and destination work is welcome.",
  },
];

export function SiteRenderer({
  config,
  packages,
  portfolio,
  reviews = [],
  studioSlug,
  preview = false,
}: {
  config: WebsiteConfig;
  packages: Package[];
  portfolio: PortfolioImage[];
  reviews?: Review[];
  studioSlug: string;
  preview?: boolean;
}) {
  const fontClass = FONT_CLASS[config.theme.font];
  const sections = visibleSections(config);
  const heroImage = config.hero.imageUrl || portfolio[0]?.url || "";
  const accent = config.theme.accent;

  return (
    <div
      className={`min-h-screen bg-[var(--site-paper)] text-[var(--site-ink)] ${fontClass}`}
      style={
        {
          "--site-paper": config.theme.paper,
          "--site-ink": config.theme.ink,
          "--site-accent": accent,
        } as React.CSSProperties
      }
    >
      <header className="sticky top-0 z-30 border-b border-current/10 bg-[var(--site-paper)]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href={`/site/${studioSlug}`} className="text-xl tracking-tight">
            {config.brand.name}
          </Link>
          <nav className="hidden items-center gap-7 text-xs uppercase tracking-[0.16em] opacity-70 md:flex">
            {sections
              .filter((section) =>
                ["portfolio", "packages", "about", "journal"].includes(section.type),
              )
              .map((section) => (
                <a key={section.id} href={`#${section.type}`} className="hover:opacity-100">
                  {section.title}
                </a>
              ))}
            <a href="#inquiry" style={{ color: accent }}>
              Enquire
            </a>
          </nav>
          <a
            href={`mailto:${config.contact.email}`}
            className="hidden text-xs uppercase tracking-[0.16em] opacity-70 hover:opacity-100 sm:block"
          >
            {config.contact.email}
          </a>
        </div>
      </header>

      {sections.map((section) => {
        switch (section.type) {
          case "hero":
            return (
              <section key={section.id} className="relative overflow-hidden">
                {config.hero.layout === "split" ? (
                  <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 md:grid-cols-2 md:py-24">
                    <div className="space-y-6">
                      <p
                        className="text-[0.68rem] font-semibold uppercase tracking-[0.24em]"
                        style={{ color: accent }}
                      >
                        {config.hero.eyebrow}
                      </p>
                      <h1 className="text-5xl leading-[1.02] md:text-6xl">
                        {config.hero.headline}
                      </h1>
                      <p className="max-w-md text-sm leading-relaxed opacity-65">
                        {config.hero.subheadline}
                      </p>
                      <a
                        href="#inquiry"
                        className="inline-flex h-11 items-center gap-2 rounded-full px-6 text-xs font-medium uppercase tracking-[0.16em] text-white"
                        style={{ backgroundColor: accent }}
                      >
                        Check your date <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                    {heroImage ? (
                      <div className="relative aspect-[4/5] overflow-hidden rounded-sm">
                        <Image
                          src={heroImage}
                          alt=""
                          fill
                          sizes="(max-width: 768px) 100vw, 50vw"
                          className="object-cover"
                          priority={!preview}
                        />
                      </div>
                    ) : null}
                  </div>
                ) : config.hero.layout === "centered" ? (
                  <div className="mx-auto max-w-4xl px-6 py-20 text-center md:py-28">
                    <p
                      className="text-[0.68rem] font-semibold uppercase tracking-[0.24em]"
                      style={{ color: accent }}
                    >
                      {config.hero.eyebrow}
                    </p>
                    <h1 className="mt-5 text-5xl leading-[1.02] md:text-7xl">
                      {config.hero.headline}
                    </h1>
                    <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed opacity-65">
                      {config.hero.subheadline}
                    </p>
                    <a
                      href="#inquiry"
                      className="mt-7 inline-flex h-11 items-center gap-2 rounded-full px-6 text-xs font-medium uppercase tracking-[0.16em] text-white"
                      style={{ backgroundColor: accent }}
                    >
                      Enquire <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                    {heroImage ? (
                      <div className="relative mx-auto mt-12 aspect-[16/9] w-full overflow-hidden rounded-sm">
                        <Image src={heroImage} alt="" fill sizes="100vw" className="object-cover" />
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="relative flex min-h-[70vh] items-end">
                    {heroImage ? (
                      <Image
                        src={heroImage}
                        alt=""
                        fill
                        sizes="100vw"
                        className="object-cover"
                        priority={!preview}
                      />
                    ) : null}
                    <div
                      className="absolute inset-0"
                      style={{
                        background: `linear-gradient(to top, rgba(0,0,0,${Math.max(
                          0.35,
                          config.hero.overlay,
                        )}), rgba(0,0,0,0.1))`,
                      }}
                    />
                    <div className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-16 text-white">
                      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-white/70">
                        {config.hero.eyebrow}
                      </p>
                      <h1 className="mt-4 max-w-3xl text-5xl leading-[1.02] md:text-7xl">
                        {config.hero.headline}
                      </h1>
                      <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/75">
                        {config.hero.subheadline}
                      </p>
                      <a
                        href="#inquiry"
                        className="mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-xs font-medium uppercase tracking-[0.16em] text-black"
                      >
                        Enquire <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                )}
              </section>
            );

          case "intro":
            return (
              <section key={section.id} className="border-t border-current/10">
                <div className="mx-auto grid max-w-6xl gap-8 px-6 py-16 md:grid-cols-[0.8fr_1.2fr] md:py-20">
                  <p
                    className="text-[0.68rem] font-semibold uppercase tracking-[0.24em]"
                    style={{ color: accent }}
                  >
                    {config.hero.eyebrow}
                  </p>
                  <div className="space-y-5">
                    <p className="text-3xl leading-snug md:text-4xl">
                      {config.brand.tagline}
                    </p>
                    <p className="max-w-2xl text-sm leading-relaxed opacity-65">
                      {config.brand.description}
                    </p>
                  </div>
                </div>
              </section>
            );

          case "portfolio":
            return (
              <section key={section.id} id="portfolio" className="border-t border-current/10">
                <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
                  <div className="mb-8 flex items-end justify-between">
                    <h2 className="text-4xl">Selected work</h2>
                    <p className="text-[0.68rem] uppercase tracking-[0.2em] opacity-50">
                      {portfolio.length} frames
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    {portfolio.map((image, index) => (
                      <div
                        key={image.id}
                        className={`relative overflow-hidden ${
                          index % 5 === 0
                            ? "col-span-2 aspect-[16/10]"
                            : "aspect-[4/5]"
                        }`}
                      >
                        <Image
                          src={image.thumbUrl || image.url}
                          alt={image.alt}
                          fill
                          sizes="(max-width: 768px) 50vw, 33vw"
                          className="object-cover transition duration-700 hover:scale-[1.02]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );

          case "collections":
            return (
              <section key={section.id} className="border-t border-current/10">
                <div className="mx-auto max-w-6xl px-6 py-16">
                  <h2 className="mb-6 text-4xl">Collections</h2>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from(
                      new Set(portfolio.map((image) => image.collection || "Stories")),
                    ).map((collection) => {
                      const cover = portfolio.find(
                        (image) => (image.collection || "Stories") === collection,
                      );
                      return (
                        <div key={collection} className="space-y-2">
                          {cover ? (
                            <div className="relative aspect-[4/3] overflow-hidden">
                              <Image
                                src={cover.thumbUrl || cover.url}
                                alt={cover.alt}
                                fill
                                sizes="33vw"
                                className="object-cover"
                              />
                            </div>
                          ) : null}
                          <p className="text-sm uppercase tracking-[0.18em] opacity-70">
                            {collection}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );

          case "packages":
            return (
              <section key={section.id} id="packages" className="border-t border-current/10">
                <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
                  <p
                    className="text-[0.68rem] font-semibold uppercase tracking-[0.24em]"
                    style={{ color: accent }}
                  >
                    Investment
                  </p>
                  <h2 className="mt-3 text-4xl">Packages</h2>
                  <div className="mt-8 grid gap-4 md:grid-cols-3">
                    {packages.map((pkg) => (
                      <div
                        key={pkg.id}
                        className="flex flex-col justify-between border border-current/15 p-6"
                      >
                        <div>
                          <p className="text-xs uppercase tracking-[0.18em] opacity-50">
                            {pkg.genre.replace("_", " ")}
                          </p>
                          <h3 className="mt-2 text-2xl">{pkg.name}</h3>
                          <p className="mt-3 text-sm leading-relaxed opacity-60">
                            {pkg.description}
                          </p>
                          <p className="mt-5 text-3xl">
                            {formatCurrency(pkg.price, pkg.currency)}
                          </p>
                          <ul className="mt-4 space-y-1.5 text-xs opacity-60">
                            {pkg.deliverables.map((deliverable) => (
                              <li key={deliverable}>— {deliverable}</li>
                            ))}
                          </ul>
                        </div>
                        <a
                          href="#inquiry"
                          className="mt-6 inline-flex h-10 items-center justify-center rounded-full border border-current/30 text-[0.68rem] uppercase tracking-[0.18em] transition hover:bg-[var(--site-ink)] hover:text-[var(--site-paper)]"
                        >
                          Enquire
                        </a>
                      </div>
                    ))}
                    {!packages.length ? (
                      <p className="text-sm opacity-60">
                        Packages are being updated. Get in touch for a custom quote.
                      </p>
                    ) : null}
                  </div>
                </div>
              </section>
            );

          case "about":
            return (
              <section key={section.id} id="about" className="border-t border-current/10">
                <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 md:grid-cols-2 md:py-20">
                  <div className="relative aspect-[4/5] overflow-hidden">
                    {portfolio[1] || portfolio[0] ? (
                      <Image
                        src={
                          (portfolio[1] || portfolio[0]).thumbUrl ||
                          (portfolio[1] || portfolio[0]).url
                        }
                        alt=""
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="space-y-5">
                    <p
                      className="text-[0.68rem] font-semibold uppercase tracking-[0.24em]"
                      style={{ color: accent }}
                    >
                      The studio
                    </p>
                    <h2 className="text-4xl">Hello, {config.brand.name}.</h2>
                    <p className="text-sm leading-relaxed opacity-65">
                      {config.brand.description}
                    </p>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs uppercase tracking-[0.14em] opacity-60">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" /> {config.contact.city}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" /> {config.contact.email}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" /> {config.contact.phone}
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            );

          case "process":
            return (
              <section key={section.id} className="border-t border-current/10">
                <div className="mx-auto max-w-6xl px-6 py-16">
                  <h2 className="text-4xl">How it works</h2>
                  <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {PROCESS_STEPS.map((step, index) => (
                      <div key={step.title} className="space-y-2">
                        <p className="text-3xl" style={{ color: accent }}>
                          0{index + 1}
                        </p>
                        <p className="text-lg">{step.title}</p>
                        <p className="text-sm leading-relaxed opacity-60">{step.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );

          case "testimonials":
            return (
              <section key={section.id} className="border-t border-current/10">
                <div className="mx-auto max-w-6xl px-6 py-16">
                  <h2 className="text-4xl">Kind words</h2>
                  <div className="mt-8 grid gap-6 md:grid-cols-2">
                    {(reviews.length ? reviews : []).slice(0, 4).map((review) => (
                      <figure key={review.id} className="border-l border-current/20 pl-5">
                        <Stars rating={review.rating} showValue={false} />
                        <blockquote className="mt-3 text-xl leading-snug">
                          “{review.body}”
                        </blockquote>
                        <figcaption className="mt-3 text-xs uppercase tracking-[0.16em] opacity-50">
                          {review.clientName} · {review.event}
                        </figcaption>
                      </figure>
                    ))}
                    {!reviews.length ? (
                      <p className="text-sm opacity-60">
                        Client stories will appear here after the first delivered gallery.
                      </p>
                    ) : null}
                  </div>
                </div>
              </section>
            );

          case "faq":
            return (
              <section key={section.id} className="border-t border-current/10">
                <div className="mx-auto max-w-4xl px-6 py-16">
                  <h2 className="text-4xl">Questions</h2>
                  <div className="mt-8 divide-y divide-current/10">
                    {FAQS.map((faq) => (
                      <details key={faq.q} className="group py-4">
                        <summary className="cursor-pointer list-none text-lg marker:hidden">
                          <span className="flex items-center justify-between gap-4">
                            {faq.q}
                            <span style={{ color: accent }}>+</span>
                          </span>
                        </summary>
                        <p className="mt-3 text-sm leading-relaxed opacity-60">{faq.a}</p>
                      </details>
                    ))}
                  </div>
                </div>
              </section>
            );

          case "availability":
            return (
              <section key={section.id} className="border-t border-current/10">
                <div className="mx-auto max-w-6xl px-6 py-16 text-center">
                  <p className="text-[0.68rem] uppercase tracking-[0.24em] opacity-50">
                    Currently booking
                  </p>
                  <p className="mt-3 text-4xl">A handful of dates left this season.</p>
                  <a
                    href="#inquiry"
                    className="mt-6 inline-flex h-11 items-center rounded-full px-6 text-xs font-medium uppercase tracking-[0.16em] text-white"
                    style={{ backgroundColor: accent }}
                  >
                    Check availability
                  </a>
                </div>
              </section>
            );

          case "journal":
            return (
              <section key={section.id} className="border-t border-current/10">
                <div className="mx-auto max-w-6xl px-6 py-16">
                  <h2 className="text-4xl">Journal</h2>
                  <div className="mt-8 grid gap-6 md:grid-cols-3">
                    {[
                      "What to wear to your portrait session",
                      "A Udaipur wedding, three days, one story",
                      "Why we still print photographs",
                    ].map((title, index) => (
                      <article key={title} className="space-y-2 border-t border-current/20 pt-4">
                        <p className="text-xs uppercase tracking-[0.16em] opacity-50">
                          Notes · 0{index + 1}
                        </p>
                        <h3 className="text-xl leading-snug">{title}</h3>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );

          case "inquiry":
            return (
              <section key={section.id} id="inquiry" className="border-t border-current/10">
                <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-[1fr_1.1fr] md:py-20">
                  <div className="space-y-5">
                    <p
                      className="text-[0.68rem] font-semibold uppercase tracking-[0.24em]"
                      style={{ color: accent }}
                    >
                      Enquire
                    </p>
                    <h2 className="text-4xl">Let’s talk about your day.</h2>
                    <p className="text-sm leading-relaxed opacity-65">
                      Tell me the date, the place and what you are imagining. I
                      reply to every inquiry personally, usually within a day.
                    </p>
                    <p className="text-xs uppercase tracking-[0.16em] opacity-50">
                      {config.contact.email} · {config.contact.phone}
                    </p>
                  </div>
                  {preview ? (
                    <div className="rounded-2xl border border-current/15 p-6 text-sm opacity-60">
                      The inquiry form appears here on the published site.
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-current/15 bg-white p-6 text-ink">
                      <InquiryForm
                        studioSlug={studioSlug}
                        studioName={config.brand.name}
                      />
                    </div>
                  )}
                </div>
              </section>
            );

          case "footer":
            return (
              <footer
                key={section.id}
                className="border-t border-current/10 bg-[var(--site-ink)] text-[var(--site-paper)]"
              >
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-xs uppercase tracking-[0.16em] opacity-80">
                  <span>
                    © {new Date().getFullYear()} {config.brand.name}
                  </span>
                  <span>{config.contact.city}</span>
                  <a href="#inquiry" className="hover:opacity-100">
                    Enquire
                  </a>
                </div>
              </footer>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
