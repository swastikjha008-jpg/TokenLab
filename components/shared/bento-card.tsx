import { useId, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface BentoCardProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Stagger for the entrance animation, in ms. */
  delay?: number;
  /** Remove default padding (for edge-to-edge content). */
  flush?: boolean;
}

/** Shared card surface: thin neutral border, 16px radius, subtle top highlight. */
export function BentoCard({
  title,
  description,
  icon,
  action,
  children,
  className,
  delay,
  flush = false,
}: BentoCardProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      style={delay !== undefined ? ({ animationDelay: `${delay}ms` } as CSSProperties) : undefined}
      className={cn(
        "group/card relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors duration-300 hover:border-[#383846]",
        delay !== undefined && "animate-fade-up",
        !flush && "p-5 md:p-6",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
      />
      {(title || action) && (
        <header className={cn("mb-4 flex items-start justify-between gap-3", flush && "p-5 pb-0 md:p-6 md:pb-0")}>
          <div className="flex min-w-0 items-start gap-3">
            {icon && (
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.04] text-accent-2">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              {title && (
                <h2 id={titleId} className="text-[15px] font-semibold leading-tight tracking-tight text-fg">
                  {title}
                </h2>
              )}
              {description && (
                <p className="mt-1 text-[13px] leading-snug text-fg-2">{description}</p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
