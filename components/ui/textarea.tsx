import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

interface TextareaProps extends ComponentProps<"textarea"> {
  wrapperClassName?: string;
}

/** Near-black, monospaced, resizable textarea with the gradient focus ring. */
export function Textarea({ className, wrapperClassName, ...props }: TextareaProps) {
  return (
    <div className={cn("focus-gradient rounded-xl", wrapperClassName)}>
      <textarea
        className={cn(
          "block w-full resize-y rounded-[inherit] bg-transparent p-4 font-mono text-[13.5px] leading-7 text-fg outline-none placeholder:text-fg-3",
          className,
        )}
        {...props}
      />
    </div>
  );
}
