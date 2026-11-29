import { useId } from "react";
import { cn } from "@/lib/utils";

/** Four "token blocks": three filled with the brand gradient, one dashed (the next token). */
export function LogoMark({ className }: { className?: string }) {
  const gid = useId();
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-7 shrink-0", className)}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#78B8F9" />
          <stop offset=".5" stopColor="#5667FF" />
          <stop offset="1" stopColor="#4D2FF9" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="11" height="11" rx="3" fill={`url(#${gid})`} />
      <rect x="18" y="3" width="11" height="11" rx="3" fill={`url(#${gid})`} opacity=".7" />
      <rect x="3" y="18" width="11" height="11" rx="3" fill={`url(#${gid})`} opacity=".45" />
      <rect
        x="18.75"
        y="18.75"
        width="9.5"
        height="9.5"
        rx="2.6"
        stroke={`url(#${gid})`}
        strokeWidth="1.6"
        strokeDasharray="2.6 2.6"
      />
    </svg>
  );
}

export function TokenLabLogo({
  className,
  markClassName,
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      <span className="text-[17px] font-semibold tracking-tight text-fg">TokenLab</span>
    </span>
  );
}
