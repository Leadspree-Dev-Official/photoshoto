import { cn } from "@/lib/utils";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

export function MetricCard({
  label,
  value,
  change,
  tone = "neutral",
  hint,
}: {
  label: string;
  value: string;
  change?: string;
  tone?: "up" | "down" | "neutral";
  hint?: string;
}) {
  const TrendIcon =
    tone === "up" ? ArrowUpRight : tone === "down" ? ArrowDownRight : Minus;

  return (
    <div className="paper-card rounded-2xl p-5">
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl leading-none">{value}</p>
      <div className="mt-2.5 flex items-center gap-2 text-xs text-muted">
        {change ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
              tone === "up" && "bg-sage-soft text-sage",
              tone === "down" && "bg-red-50 text-red-700",
              tone === "neutral" && "bg-paper-deep text-ink-soft",
            )}
          >
            <TrendIcon className="h-3 w-3" />
            {change}
          </span>
        ) : null}
        {hint ? <span>{hint}</span> : null}
      </div>
    </div>
  );
}
