import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { buttonVariants, type ButtonSize } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface GradientButtonProps {
  href: string;
  children: ReactNode;
  size?: ButtonSize;
  arrow?: boolean;
  className?: string;
}

/** Primary CTA: animated blue-purple gradient with a sweeping highlight. */
export function GradientButton({
  href,
  children,
  size = "lg",
  arrow = true,
  className,
}: GradientButtonProps) {
  return (
    <Link
      href={href}
      className={cn("group", buttonVariants({ variant: "primary", size, className }))}
    >
      <span className="relative z-10">{children}</span>
      {arrow && (
        <ArrowRight
          aria-hidden="true"
          className="relative z-10 size-4 transition-transform duration-200 group-hover:translate-x-0.5"
        />
      )}
    </Link>
  );
}
