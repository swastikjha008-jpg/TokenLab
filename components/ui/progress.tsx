import { cn } from "@/lib/utils";

interface ProgressProps {
  /** 0–100. Values above 100 render as a full bar. */
  value: number;
  label: string;
  tone?: "brand" | "warning" | "danger";
  /** Play a one-time grow-in animation on mount. */
  animateIn?: boolean;
  className?: string;
}

export function Progress({
  value,
  label,
  tone = "brand",
  animateIn = false,
  className,
}: ProgressProps) {
  const pct = Math.min(100, Math.max(0, value));
  // Keep tiny but non-zero values visible as a sliver.
  const width = value > 0 ? Math.max(pct, 0.6) : 0;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct * 10) / 10}
      className={cn(
        "relative h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06] ring-1 ring-inset ring-white/[0.04]",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500 ease-out",
          tone === "brand" && "bg-brand",
          tone === "warning" && "bg-gradient-to-r from-warning to-[#f97316]",
          tone === "danger" && "bg-gradient-to-r from-[#fb923c] to-[#f87171]",
          animateIn && "animate-bar-in",
        )}
        style={{
          width: `${width}%`,
          boxShadow:
            tone === "brand"
              ? "0 0 18px rgba(86,103,255,0.55)"
              : tone === "warning"
                ? "0 0 18px rgba(251,191,36,0.4)"
                : "0 0 18px rgba(248,113,113,0.45)",
        }}
      />
    </div>
  );
}
