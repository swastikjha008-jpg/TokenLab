import { getProvider } from "@/lib/providers";
import { cn } from "@/lib/utils";

interface ProviderLogoProps {
  /** OpenRouter author slug, e.g. "openai" or "meta-llama". */
  author: string;
  /** Tile size in px. */
  size?: number;
  className?: string;
}

/** Real provider logo on a quiet tile; monogram badge when no logo is available. */
export function ProviderLogo({ author, size = 24, className }: ProviderLogoProps) {
  const provider = getProvider(author);
  const inner = Math.round(size * 0.62);

  return (
    <span
      aria-hidden="true"
      title={provider.name}
      style={{ width: size, height: size }}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg border border-white/[0.09] bg-white/[0.045]",
        className,
      )}
    >
      {provider.logo ? (
        // Static SVG assets from /public/logos — next/image adds nothing for vector files.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={provider.logo}
          alt=""
          width={inner}
          height={inner}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="select-none"
          style={{ width: inner, height: inner }}
        />
      ) : (
        <span
          className="font-mono font-semibold"
          style={{ color: provider.color, fontSize: Math.max(9, Math.round(size * 0.42)) }}
        >
          {provider.name.charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}
