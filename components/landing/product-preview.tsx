import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { DemoDataIndicator } from "@/components/shared/demo-data-indicator";
import { ContextProgress } from "@/components/shared/context-progress";
import { CostBreakdown } from "@/components/shared/cost-breakdown";
import { ProviderLogo } from "@/components/shared/provider-logo";
import { TokenSegment } from "@/components/playground/token-segment";
import { PREVIEW_MODEL, SAMPLE_PROMPT, SCENARIO, sampleCost } from "@/data/landing-samples";
import { analyzeContext } from "@/lib/engines/context-engine";
import { formatUsd } from "@/lib/formatters";
import { sampleSegments } from "@/lib/sample-tokens";
import { formatNumber } from "@/lib/utils";

export function ProductPreview() {
  const segments = sampleSegments(SAMPLE_PROMPT);
  const usage = analyzeContext({
    inputTokens: SCENARIO.inputTokens,
    expectedOutputTokens: SCENARIO.outputTokens,
    contextLength: PREVIEW_MODEL.contextLength,
    maxCompletionTokens: null,
  });
  const cost = sampleCost(PREVIEW_MODEL, SCENARIO.inputTokens, SCENARIO.outputTokens);

  return (
    <section aria-labelledby="preview-title" className="relative px-5 pt-10 pb-24 sm:pt-16 md:pb-32">
      <div aria-hidden="true" className="dot-grid pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(50%_100%_at_50%_0%,rgba(86,103,255,0.14),transparent)]"
      />

      <div className="relative mx-auto max-w-[1100px]">
        <Reveal>
          <SectionHeading
            id="preview-title"
            eyebrow="Product preview"
            title="See what your prompts are made of."
            description="A live-feeling miniature of the playground: tokens, context and cost, side by side."
          />
        </Reveal>

        <Reveal delay={0.1} className="mt-12 md:mt-16">
          <Link
            href="/playground"
            aria-label="Open the TokenLab Prompt Playground"
            className="group block rounded-[20px] border border-line bg-surface/80 p-3 shadow-[0_40px_120px_-40px_rgba(86,103,255,0.45)] transition-all duration-300 hover:border-[#3f3f50] hover:shadow-[0_40px_140px_-30px_rgba(86,103,255,0.6)] sm:p-4"
          >
            {/* Window chrome */}
            <div className="flex items-center justify-between gap-3 px-2 pb-3">
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="flex gap-1.5">
                  <span className="size-2.5 rounded-full bg-white/10" />
                  <span className="size-2.5 rounded-full bg-white/10" />
                  <span className="size-2.5 rounded-full bg-white/10" />
                </span>
                <span className="font-mono text-xs text-fg-2">Prompt Playground</span>
              </div>
              <DemoDataIndicator label="Demo data" hint="Sample prompt and illustrative prices — the playground uses live OpenRouter data." />
            </div>

            <div className="grid gap-3 md:grid-cols-5">
              {/* Editor */}
              <div className="flex flex-col rounded-xl border border-line bg-field p-4 md:col-span-3">
                <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-fg-2">
                  <span>Prompt input</span>
                  <span className="rounded-md border border-white/[0.06] bg-white/[0.04] px-2 py-0.5 normal-case tracking-normal text-fg">
                    ~{formatNumber(SCENARIO.inputTokens)} tokens
                  </span>
                </div>
                <p className="whitespace-pre-wrap font-mono text-[12.5px] leading-7 text-fg sm:text-[13px]">
                  {segments.map((s) => (
                    <TokenSegment key={s.index} index={s.index} text={s.text} />
                  ))}
                  <span aria-hidden="true" className="ml-1 text-fg-3">
                    … document continues
                  </span>
                </p>
                <p className="mt-auto pt-4 text-[11px] text-fg-2">
                  Illustrative segmentation — not a model-specific tokenizer.
                </p>
              </div>

              {/* Context + cost */}
              <div className="flex flex-col gap-3 md:col-span-2">
                <div className="rounded-xl border border-line bg-field p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-fg-2">Context window</p>
                  <p className="mt-2 font-mono text-4xl font-medium tracking-tight tabular-nums text-fg">
                    {(usage.utilizationPercent ?? 0).toFixed(1)}
                    <span className="text-xl text-fg-2">%</span>
                  </p>
                  <ContextProgress
                    percent={usage.utilizationPercent}
                    status={usage.status}
                    animateIn
                    leftLabel={`${formatNumber(usage.reservedContext)} / ${formatNumber(PREVIEW_MODEL.contextLength)}`}
                    className="mt-3"
                  />
                </div>

                <div className="flex-1 rounded-xl border border-line bg-field p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-fg-2">Estimated cost</p>
                    <span className="flex items-center gap-1.5 text-[11px] text-fg-2">
                      <ProviderLogo author={PREVIEW_MODEL.author} size={22} />
                      {PREVIEW_MODEL.name}
                    </span>
                  </div>
                  <p className="mb-3 font-mono text-2xl font-medium tabular-nums text-gradient">
                    {formatUsd(cost.totalCost)}
                  </p>
                  <CostBreakdown
                    estimate={cost}
                    inputTokens={SCENARIO.inputTokens}
                    outputTokens={SCENARIO.outputTokens}
                    inputPerMillion={PREVIEW_MODEL.inputPerMillion}
                    outputPerMillion={PREVIEW_MODEL.outputPerMillion}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-1.5 px-2 pt-3 text-sm text-fg-2 transition-colors group-hover:text-fg">
              Open in the playground
              <ArrowUpRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
