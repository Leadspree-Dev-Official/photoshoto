import { Badge } from "@/components/ui/badge";

export function StudioPageHeader({
  eyebrow,
  title,
  description,
  actions,
  badge,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: { label: string; tone?: "neutral" | "clay" | "sage" | "gold" | "ink" | "danger" };
}) {
  return (
    <header className="border-b border-line bg-[#fffdf8] px-6 py-7 md:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          {badge ? <Badge tone={badge.tone ?? "gold"}>{badge.label}</Badge> : null}
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h1 className="font-display text-3xl leading-tight">{title}</h1>
          {description ? (
            <p className="max-w-2xl text-sm leading-relaxed text-muted">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className="flex items-center gap-3">{actions}</div> : null}
      </div>
    </header>
  );
}
