"use client";

import { useState, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "focus-gradient h-10 w-full rounded-[10px] px-3 text-sm text-fg outline-none placeholder:text-fg-3",
        className,
      )}
      {...props}
    />
  );
}

interface NumberInputProps {
  id: string;
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max: number;
  className?: string;
  "aria-describedby"?: string;
}

/**
 * Integer-only field. Strips every non-digit (so no negatives, decimals or
 * exponents can be entered) and clamps to [min, max].
 */
export function NumberInput({
  id,
  value,
  onValueChange,
  min = 0,
  max,
  className,
  ...rest
}: NumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      id={id}
      inputMode="numeric"
      autoComplete="off"
      value={draft ?? String(value)}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, "").slice(0, 12);
        const parsed = digits === "" ? min : Math.min(max, Math.max(min, Number(digits)));
        setDraft(digits === "" ? "" : String(parsed));
        onValueChange(parsed);
      }}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={() => setDraft(null)}
      className={cn(
        "focus-gradient h-10 w-full rounded-[10px] px-3 text-right font-mono text-sm tabular-nums text-fg outline-none",
        className,
      )}
      {...rest}
    />
  );
}
