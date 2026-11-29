import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "outline" | "ghost" | "subtle";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,border-color,color,transform,box-shadow,opacity] duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45";

const variants: Record<ButtonVariant, string> = {
  primary: "btn-sweep",
  outline:
    "border border-line bg-transparent text-fg hover:border-[#3d3d4b] hover:bg-white/[0.04]",
  ghost: "text-fg-2 hover:bg-white/[0.06] hover:text-fg",
  subtle: "border border-white/[0.06] bg-white/[0.05] text-fg hover:bg-white/[0.09]",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 rounded-[10px] px-3 text-[13px] pointer-coarse:h-10",
  md: "h-10 rounded-[11px] px-4 text-sm",
  lg: "h-12 rounded-xl px-6 text-[15px]",
  icon: "size-9 rounded-[10px] pointer-coarse:size-11",
};

export function buttonVariants({
  variant = "outline",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(base, variants[variant], sizes[size], className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = "outline",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  );
}
