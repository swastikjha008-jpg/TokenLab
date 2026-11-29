import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  id?: string;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  id,
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn("mx-auto max-w-2xl text-center", className)}>
      {eyebrow && (
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.18em] text-accent-2">
          {eyebrow}
        </p>
      )}
      <h2
        id={id}
        className="text-balance text-3xl font-semibold tracking-tight text-fg sm:text-4xl md:text-[44px] md:leading-[1.1]"
      >
        {title}
      </h2>
      {description && (
        <p className="mx-auto mt-4 max-w-xl text-pretty text-base leading-relaxed text-fg-2 sm:text-lg">
          {description}
        </p>
      )}
    </div>
  );
}
