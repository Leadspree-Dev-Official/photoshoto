import * as React from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "clay" | "sage" | "gold" | "ink" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-paper-deep text-ink-soft border-line",
  clay: "bg-clay/10 text-clay-deep border-clay/25",
  sage: "bg-sage-soft text-sage border-sage/30",
  gold: "bg-[#f6ecd9] text-[#7a5a22] border-[#e3cda6]",
  ink: "bg-ink text-paper border-ink",
  danger: "bg-red-50 text-red-800 border-red-200",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.14em]",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
