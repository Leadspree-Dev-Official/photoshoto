import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({
  rating,
  count,
  className,
  showValue = true,
}: {
  rating: number;
  count?: number;
  className?: string;
  showValue?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="inline-flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            key={index}
            aria-hidden
            className={cn(
              "h-3.5 w-3.5",
              index < Math.round(rating)
                ? "fill-gold text-gold"
                : "fill-transparent text-line",
            )}
          />
        ))}
      </span>
      {showValue ? (
        <span className="text-xs font-medium text-ink-soft">
          {rating.toFixed(1)}
          {typeof count === "number" ? ` (${count})` : ""}
        </span>
      ) : null}
    </span>
  );
}
