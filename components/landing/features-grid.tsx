import {
  Binary,
  CircleDollarSign,
  Gauge,
  History,
  Lightbulb,
  Scale,
} from "lucide-react";
import type { ReactNode } from "react";
import { Reveal } from "@/components/shared/reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { BentoCard } from "@/components/shared/bento-card";
import { ContextProgress } from "@/components/shared/context-progress";
import { CostBreakdown } from "@/components/shared/cost-breakdown";
import { ProviderLogo } from "@/components/shared/provider-logo";
import { TokenSegment } from "@/components/playground/token-segment";
import { COMPARE_MODELS, COST_MODEL, TOKEN_SAMPLE, sampleCost } from "@/data/landing-samples";
import { formatUsd } from "@/lib/formatters";
import { sampleSegments } from "@/lib/sample-tokens";
import { cn, formatContext } from "@/lib/utils";

function TokenVisual() {
  const segments = sampleSegments(TOKEN_SAMPLE);
  return (
    <div className="rounded-xl border border-line bg-field p-4">
      <p className="font-mono text-[15px] leading-9 text-fg sm:text-base">
        {segments.map((s) => (
          <TokenSegment key={s.index} index={s.index} text={s.text} />
        ))}
      </p>
      <p className="mt-3 border-t border-line pt-3 font-mono text-[11px] text-fg-2">
        ~{segments.length} tokens · {TOKEN_SAMPLE.length} characters · illustrative segmentation
      </p>
    </div>
  );
}

function CostVisual() {
  const input = 1_200;
  const output = 400;
  const estimate = sampleCost(COST_MODEL, input, output);
  return (
    <div className="rounded-xl border border-line bg-field p-4">
      <p className="mb-3 font-mono text-xl font-medium tabular-nums text-gradient">{formatUsd(estimate.totalCost)}</p>
      <CostBreakdown
        estimate={estimate}
        inputTokens={input}
        outputTokens={output}
        inputPerMillion={COST_MODEL.inputPerMillion}
        outputPerMillion={COST_MODEL.outputPerMillion}
      />
    </div>
  );
}

function ContextVisual() {
  return (
    <div className="rounded-xl border border-line bg-field p-4">
      <p className="font-mono text-3xl font-medium tabular-nums text-fg">
        62.4<span className="text-lg text-fg-2">%</span>
      </p>
      <ContextProgress percent={62.4} animateIn leftLabel="124.8K / 200K" className="mt-3" />
    </div>
  );
}

function CompareVisual() {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-field">
      <table className="w-full min-w-[360px] border-collapse text-left font-mono text-xs">
        <caption className="sr-only">Sample model comparison using illustrative data</caption>
        <thead>
          <tr className="border-b border-line text-[10.5px] tracking-wider text-fg-2 uppercase">
            <th scope="col" className="px-3 py-2.5 font-medium">Model</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Context</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">In / Out $M</th>
          </tr>
        </thead>
        <tbody>
          {COMPARE_MODELS.map((m) => (
            <tr key={m.name} className="border-b border-white/[0.05] last:border-0">
              <th scope="row" className="px-3 py-2.5 font-sans text-[13px] font-normal text-fg">
                <span className="flex items-center gap-2.5">
                  <ProviderLogo author={m.author} size={24} />
                  {m.name}
                </span>
              </th>
              <td className="px-3 py-2.5 text-right tabular-nums text-fg-2">{formatContext(m.contextLength)}</td>
              <td className="px-3 py-2.5 text-right tabular-nums text-fg">
                ${Number(m.inputPerMillion).toFixed(2)} / ${Number(m.outputPerMillion).toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InsightsVisual() {
  const mark = "rounded bg-warning/15 px-0.5 text-warning ring-1 ring-warning/30";
  return (
    <div className="rounded-xl border border-line bg-field p-4 font-mono text-[13px] leading-7 text-fg-2">
      <p>
        <span className={mark}>Please make sure to be concise.</span> Summarize the notes below. List the key
        changes first.
      </p>
      <p className="mt-2">
        …<span className={mark}>Please make sure to be concise.</span>
      </p>
      <p className="mt-3 flex items-center gap-2 font-sans text-xs text-fg-2">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
        Repeated phrase · found 2×
      </p>
    </div>
  );
}

function HistoryVisual() {
  const items = ["Release notes summarizer", "Code review assistant", "Support reply drafter"];
  return (
    <div className="relative mt-2 h-[132px]" aria-hidden="true">
      {items.map((title, i) => (
        <div
          key={title}
          className="absolute inset-x-0 rounded-xl border border-line bg-field px-4 py-3 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.9)]"
          style={{
            top: i * 22,
            transform: `scale(${1 - (2 - i) * 0.04})`,
            opacity: 0.5 + i * 0.25,
            zIndex: i,
          }}
        >
          <p className="truncate text-[13px] font-medium text-fg">{title}</p>
          <p className="mt-0.5 font-mono text-[11px] text-fg-2">Saved in this browser</p>
        </div>
      ))}
    </div>
  );
}

interface Feature {
  title: string;
  description: string;
  icon: ReactNode;
  visual: ReactNode;
  className: string;
}

const FEATURES: Feature[] = [
  {
    title: "Token Visualization",
    description: "See how text is broken into individual tokens.",
    icon: <Binary className="size-4" aria-hidden="true" />,
    visual: <TokenVisual />,
    className: "lg:col-span-4",
  },
  {
    title: "Cost Estimation",
    description: "Understand the estimated cost of sending prompts to AI models.",
    icon: <CircleDollarSign className="size-4" aria-hidden="true" />,
    visual: <CostVisual />,
    className: "lg:col-span-2",
  },
  {
    title: "Context Windows",
    description: "Understand how much context your prompts consume.",
    icon: <Gauge className="size-4" aria-hidden="true" />,
    visual: <ContextVisual />,
    className: "lg:col-span-2",
  },
  {
    title: "Model Comparison",
    description: "Compare model capabilities and token pricing.",
    icon: <Scale className="size-4" aria-hidden="true" />,
    visual: <CompareVisual />,
    className: "lg:col-span-4",
  },
  {
    title: "Prompt Insights",
    description: "Discover repeated phrases and opportunities to reduce unnecessary text.",
    icon: <Lightbulb className="size-4" aria-hidden="true" />,
    visual: <InsightsVisual />,
    className: "lg:col-span-3",
  },
  {
    title: "Local Prompt History",
    description: "Save and revisit prompts directly in your browser.",
    icon: <History className="size-4" aria-hidden="true" />,
    visual: <HistoryVisual />,
    className: "lg:col-span-3",
  },
];

export function FeaturesGrid() {
  return (
    <section id="features" aria-labelledby="features-title" className="relative px-5 py-24 md:py-32">
      <div className="mx-auto max-w-[1100px]">
        <Reveal>
          <SectionHeading
            id="features-title"
            eyebrow="Features"
            title="Everything you need to understand your tokens."
          />
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 md:mt-16 lg:grid-cols-6 lg:gap-5">
          {FEATURES.map((feature, i) => (
            <Reveal
              key={feature.title}
              delay={(i % 3) * 0.07}
              className={cn("flex min-w-0 sm:col-span-1", feature.className, i === 0 && "sm:col-span-2", i === 3 && "sm:col-span-2")}
            >
              <BentoCard
                title={feature.title}
                description={feature.description}
                icon={feature.icon}
                className="w-full"
              >
                <div className="mt-auto pt-2">{feature.visual}</div>
              </BentoCard>
            </Reveal>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-fg-2">
          Sample visuals on this page use illustrative demo data. The playground uses live OpenRouter data and real tokenizers where available.
        </p>
      </div>
    </section>
  );
}
