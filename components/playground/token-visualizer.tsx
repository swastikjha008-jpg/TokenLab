"use client";

import { Binary, Check, Copy, Info } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { AccuracyBadge } from "@/components/shared/accuracy-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { TokenSegment } from "@/components/playground/token-segment";
import type { TokenAccuracyIndicator } from "@/hooks/use-tokenizer";
import { TOKEN_PALETTE } from "@/lib/token-colors";
import { cn, formatNumber } from "@/lib/utils";
import type { TokenizationResult } from "@/types/token";

/** Rendering cap: the tokenizer returns every segment; very long prompts are shown in part. */
const MAX_RENDERED_SEGMENTS = 3000;

type View = "text" | "ids";

interface TokenVisualizerProps {
  result: TokenizationResult | null;
  indicator: TokenAccuracyIndicator;
  error: string | null;
  showBoundaries: boolean;
  modelLabel: string | null;
}

/**
 * Signature visual. Segments are inline and abut one another so the prompt reads exactly as typed
 * (whitespace and line breaks included). The inspector below shows the active segment — hover, or
 * focus the area and use the arrow keys — so meaning never depends on color alone.
 */
export function TokenVisualizer({ result, indicator, error, showBoundaries, modelLabel }: TokenVisualizerProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<View>("text");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const detailId = useId();

  useEffect(() => () => clearTimeout(timer.current), []);

  const segments = useMemo(
    () => (result ? result.segments.slice(0, MAX_RENDERED_SEGMENTS) : []),
    [result],
  );
  const truncated = result !== null && result.segments.length > MAX_RENDERED_SEGMENTS;
  const hasIds = segments.some((s) => s.tokenId !== null);
  const currentView: View = view === "ids" && hasIds ? "ids" : "text";
  const active = activeIndex !== null ? (segments[activeIndex] ?? null) : null;

  const onPointerOver = useCallback((e: PointerEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-index]");
    if (target) setActiveIndex(Number(target.dataset.index));
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (segments.length === 0) return;
    const last = segments.length - 1;
    let next: number | null = null;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = activeIndex === null ? 0 : Math.min(last, activeIndex + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = activeIndex === null ? 0 : Math.max(0, activeIndex - 1);
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = last;
        break;
      case "Escape":
        setActiveIndex(null);
        return;
    }
    if (next !== null) {
      e.preventDefault();
      setActiveIndex(next);
    }
  };

  const copyData = async () => {
    if (!result) return;
    const payload = {
      model: result.modelId,
      accuracy: result.accuracy,
      encoding: result.encoding,
      method: result.method,
      tokenCount: result.tokenCount,
      limitations: result.limitations,
      // Token ids only exist for verified tokenizers; they are null otherwise (never invented).
      segments: result.segments.map((s) => ({ index: s.index, tokenId: s.tokenId, text: s.text })),
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable — nothing else to do.
    }
  };

  const rendered = useMemo(
    () =>
      segments.map((s) => (
        <TokenSegment
          key={s.index}
          index={s.index}
          colorIndex={s.colorIndex}
          text={s.text}
          active={s.index === activeIndex}
        />
      )),
    [segments, activeIndex],
  );

  const isEmpty = !result || result.tokenCount === 0;
  const waiting = !result && indicator === "loading";

  return (
    <div className="mt-6 flex min-w-0 flex-col border-t border-line pt-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-[15px] font-semibold tracking-tight text-fg">Token Visualization</h3>
          <AccuracyBadge indicator={indicator} encoding={result?.encoding} />
        </div>
        <div className="flex items-center gap-2">
          {hasIds && (
            <div role="group" aria-label="Visualization view" className="flex rounded-lg border border-line p-0.5 text-xs">
              {(["text", "ids"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={currentView === v}
                  onClick={() => setView(v)}
                  className={cn(
                    "rounded-md px-2.5 py-1 transition-colors pointer-coarse:py-2",
                    currentView === v ? "bg-white/[0.1] text-fg" : "text-fg-2 hover:text-fg",
                  )}
                >
                  {v === "text" ? "Tokens" : "Token IDs"}
                </button>
              ))}
            </div>
          )}
          <span className="rounded-md border border-white/[0.06] bg-white/[0.04] px-2 py-1 font-mono text-xs text-fg tabular-nums">
            {result ? `${result.accuracy === "exact" ? "" : "~"}${formatNumber(result.tokenCount)} tokens` : "— tokens"}
          </span>
          <Button
            variant="subtle"
            size="sm"
            onClick={copyData}
            disabled={isEmpty}
            aria-label="Copy visualization data as JSON"
            className="gap-1.5"
          >
            {copied ? <Check className="size-3.5 text-success" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            <span className="hidden sm:inline">{copied ? "Copied" : "Copy data"}</span>
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-2 text-xs text-warning">
          {error}
        </p>
      )}

      {waiting ? (
        <div aria-hidden="true" className="min-h-[140px] animate-pulse rounded-xl border border-line bg-field" />
      ) : isEmpty ? (
        <EmptyState
          icon={<Binary className="size-4" aria-hidden="true" />}
          title="Tokens appear here"
          description="Start typing and your prompt will be split into colored segments."
          className="min-h-[140px]"
        />
      ) : (
        <>
          <div
            role="group"
            tabIndex={0}
            aria-label="Token segments. Use the arrow keys to inspect each segment."
            aria-describedby={detailId}
            onPointerOver={onPointerOver}
            onPointerLeave={() => setActiveIndex(null)}
            onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              setActiveIndex(null);
            }}
            className={cn(
              "max-h-72 min-h-[120px] overflow-auto rounded-xl border border-line bg-field p-4 font-mono text-[13.5px] leading-8 break-words whitespace-pre-wrap text-fg transition-opacity duration-200",
              !showBoundaries && "token-flat",
              indicator === "loading" && "opacity-80",
              "focus-visible:outline-2 focus-visible:outline-accent-2",
            )}
          >
            {currentView === "text" ? (
              rendered
            ) : (
              <p className="leading-9">
                {segments.map((s) => (
                  <span
                    key={s.index}
                    data-index={s.index}
                    className={cn("token-seg mr-1 inline-block px-1 text-[12.5px]", s.index === activeIndex && "is-active")}
                    style={{ "--tc": TOKEN_PALETTE[s.colorIndex % TOKEN_PALETTE.length] } as React.CSSProperties}
                  >
                    {s.tokenId ?? "·"}
                  </span>
                ))}
              </p>
            )}
          </div>

          <div
            id={detailId}
            aria-live={focused ? "polite" : "off"}
            className="mt-2 flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-fg-2"
          >
            {active ? (
              <>
                <span className="text-fg">
                  Token {formatNumber(active.index + 1)} of {result ? formatNumber(result.tokenCount) : 0}
                </span>
                {active.tokenId !== null && <span>id {active.tokenId}</span>}
                {active.byteValues && <span>{active.byteValues.length} {active.byteValues.length === 1 ? "byte" : "bytes"}</span>}
                <span className="max-w-full truncate rounded bg-white/[0.06] px-1.5 py-0.5 text-fg">
                  {JSON.stringify(active.text)}
                </span>
              </>
            ) : (
              <span>Hover a segment, or focus here and use ← → to inspect.</span>
            )}
          </div>

          <div className="mt-2 flex items-start gap-2 text-[11.5px] leading-relaxed text-fg-2">
            <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <div className="min-w-0">
              <p>
                {result?.accuracy === "exact"
                  ? `Exact segmentation for ${modelLabel ?? "this model"} (${result.encoding}) on plain text.`
                  : `Approximate segmentation${modelLabel ? ` for ${modelLabel}` : ""}. This model's real tokenizer isn't available locally, so no token IDs are shown.`}
                {truncated && ` Showing the first ${formatNumber(MAX_RENDERED_SEGMENTS)} of ${formatNumber(result.segments.length)} segments.`}
              </p>
              {result && result.limitations.length > 0 && (
                <details className="mt-1">
                  <summary className="cursor-pointer text-fg-2 underline-offset-2 hover:text-fg hover:underline">
                    About this count
                  </summary>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    {result.limitations.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
