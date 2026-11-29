import { memo, type CSSProperties, type ReactNode } from "react";
import { TOKEN_PALETTE } from "@/lib/token-colors";

interface TokenSegmentProps {
  text: string;
  index: number;
  /** Palette slot; defaults to the segment index. */
  colorIndex?: number;
  active?: boolean;
}

/** Newlines get a faint marker so line breaks stay visible inside a tinted segment. */
function renderText(text: string): ReactNode {
  if (!text.includes("\n")) return text;
  const parts = text.split("\n");
  return parts.map((part, i) => (
    <span key={i}>
      {part}
      {i < parts.length - 1 && (
        <>
          <span aria-hidden="true" className="select-none opacity-40">
            ↵
          </span>
          {"\n"}
        </>
      )}
    </span>
  ));
}

/**
 * One segment. Segments are inline and abut each other, so the original text sequence, whitespace
 * and line breaks are preserved exactly. Details live in the visualizer's inspector, so meaning
 * never depends on color alone.
 */
export const TokenSegment = memo(function TokenSegment({
  text,
  index,
  colorIndex,
  active = false,
}: TokenSegmentProps) {
  const color = TOKEN_PALETTE[(colorIndex ?? index) % TOKEN_PALETTE.length];
  return (
    <span
      data-index={index}
      className={active ? "token-seg is-active" : "token-seg"}
      style={{ "--tc": color } as CSSProperties}
    >
      {renderText(text)}
    </span>
  );
});
