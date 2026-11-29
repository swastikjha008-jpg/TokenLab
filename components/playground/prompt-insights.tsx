"use client";

import { Lightbulb } from "lucide-react";
import { BentoCard } from "@/components/shared/bento-card";
import { EmptyState } from "@/components/shared/empty-state";
import { PromptInsight } from "@/components/shared/prompt-insight";
import { formatNumber } from "@/lib/utils";
import type { PromptAnalysis } from "@/types/prompt";

interface PromptInsightsProps {
  analysis: PromptAnalysis;
  className?: string;
  delay?: number;
}

function PhraseList({ items }: { items: { phrase: string; occurrences: number }[] }) {
  return (
    <ul className="mt-1 flex flex-col gap-1">
      {items.slice(0, 4).map((p) => (
        <li key={p.phrase} className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate rounded bg-warning/10 px-1.5 py-0.5 font-mono text-[12px] text-warning">
            {p.phrase}
          </span>
          <span className="shrink-0 font-mono text-[11px]">{p.occurrences}×</span>
        </li>
      ))}
    </ul>
  );
}

export function PromptInsights({ analysis, className, delay }: PromptInsightsProps) {
  const isEmpty = analysis.characterCount === 0;
  const ws = analysis.whitespace;

  const whitespaceParts = [
    ws.runsOfSpaces > 0 && `${ws.runsOfSpaces} run${ws.runsOfSpaces === 1 ? "" : "s"} of spaces`,
    ws.trailingSpaceLines > 0 && `${ws.trailingSpaceLines} line${ws.trailingSpaceLines === 1 ? "" : "s"} with trailing spaces`,
    ws.runsOfBlankLines > 0 && `${ws.runsOfBlankLines} extra blank-line run${ws.runsOfBlankLines === 1 ? "" : "s"}`,
  ].filter(Boolean);
  const hasWhitespace = whitespaceParts.length > 0;

  const stats = [
    { label: "Characters", value: analysis.characterCount },
    { label: "Words", value: analysis.wordCount },
    { label: "Paragraphs", value: analysis.paragraphCount },
    { label: "Lines", value: analysis.lineCount },
  ];

  const clean =
    analysis.repeatedPhrases.length === 0 &&
    analysis.repeatedInstructions.length === 0 &&
    analysis.duplicatedParagraphs.length === 0 &&
    analysis.longParagraphs.length === 0 &&
    !hasWhitespace &&
    analysis.suggestions.length === 0;

  return (
    <BentoCard
      title="Prompt Insights"
      description="Local heuristics — no AI model involved."
      icon={<Lightbulb className="size-4" aria-hidden="true" />}
      className={className}
      delay={delay}
    >
      {isEmpty ? (
        <EmptyState
          icon={<Lightbulb className="size-4" aria-hidden="true" />}
          title="Nothing to analyze"
          description="Insights appear once you enter a prompt."
        />
      ) : (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-2 gap-2">
            {stats.map((s) => (
              <div key={s.label} className="rounded-lg border border-white/[0.06] bg-white/[0.025] px-3 py-2">
                <dt className="truncate font-mono text-[10px] tracking-wider text-fg-2 uppercase">{s.label}</dt>
                <dd className="mt-0.5 font-mono text-sm text-fg tabular-nums">{formatNumber(s.value)}</dd>
              </div>
            ))}
          </dl>

          <ul className="flex flex-col gap-2">
            {analysis.repeatedPhrases.length > 0 && (
              <PromptInsight tone="warning" title="Repeated phrases">
                <PhraseList items={analysis.repeatedPhrases} />
              </PromptInsight>
            )}
            {analysis.repeatedInstructions.length > 0 && (
              <PromptInsight tone="warning" title="Repeated instructions">
                <PhraseList items={analysis.repeatedInstructions} />
              </PromptInsight>
            )}
            {analysis.duplicatedParagraphs.length > 0 && (
              <PromptInsight tone="warning" title="Duplicated paragraphs">
                <PhraseList items={analysis.duplicatedParagraphs} />
              </PromptInsight>
            )}
            {analysis.longParagraphs.length > 0 && (
              <PromptInsight tone="warning" title="Long paragraphs">
                {analysis.longParagraphs
                  .slice(0, 3)
                  .map((p) => `Paragraph ${p.paragraphIndex + 1} (${formatNumber(p.words)} words)`)
                  .join(" · ")}
              </PromptInsight>
            )}
            {hasWhitespace && (
              <PromptInsight tone="info" title="Extra whitespace">
                {whitespaceParts.join(" · ")}
                {ws.removableCharacters > 0 && ` — ${formatNumber(ws.removableCharacters)} characters removable`}
              </PromptInsight>
            )}
            {analysis.suggestions.map((s) => (
              <PromptInsight key={s.code} tone="info" title="Suggestion">
                {s.message}
              </PromptInsight>
            ))}
            {clean && (
              <PromptInsight tone="ok" title="No issues found">
                Nothing stood out in this prompt.
              </PromptInsight>
            )}
          </ul>

          <p className="text-[11.5px] leading-relaxed text-fg-2">
            Suggestions are heuristics, not guaranteed improvements. TokenLab does not estimate token savings.
            {analysis.codeBlocksSkipped > 0 &&
              ` ${analysis.codeBlocksSkipped} code block${analysis.codeBlocksSkipped === 1 ? "" : "s"} skipped.`}
          </p>
        </div>
      )}
    </BentoCard>
  );
}
