"use client";

import { useCallback, useMemo, useState } from "react";
import { BentoCard } from "@/components/shared/bento-card";
import { CatalogueStatus } from "@/components/shared/catalogue-status";
import { ModelSelector } from "@/components/playground/model-selector";
import { PlaygroundHeader } from "@/components/playground/playground-header";
import { PromptEditor } from "@/components/playground/prompt-editor";
import { TokenVisualizer } from "@/components/playground/token-visualizer";
import { ContextWindow } from "@/components/playground/context-window";
import { CostEstimator } from "@/components/playground/cost-estimator";
import { ModelComparison } from "@/components/playground/model-comparison";
import { PromptInsights } from "@/components/playground/prompt-insights";
import { PromptHistory } from "@/components/playground/prompt-history";
import { EXAMPLE_PROMPTS } from "@/data/example-prompts";
import { useComparisonCounts } from "@/hooks/use-comparison-counts";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useModels } from "@/hooks/use-models";
import { usePrompt } from "@/hooks/use-prompt";
import { usePromptHistory } from "@/hooks/use-prompt-history";
import { useSettings } from "@/hooks/use-settings";
import { useTokenizer } from "@/hooks/use-tokenizer";
import { DEFAULT_EXPECTED_OUTPUT_TOKENS } from "@/lib/constants";
import { analyzePrompt } from "@/lib/engines/prompt-analysis-engine";
import { defaultComparisonIds, pickDefaultModel } from "@/lib/providers";
import { findModelForHistory } from "@/lib/storage";
import type { PromptHistoryEntry } from "@/types/prompt";

export function PlaygroundWorkspace() {
  const catalogue = useModels();
  const { models, status, refresh } = catalogue;
  const { text, setText, stats } = usePrompt(EXAMPLE_PROMPTS[0].text);
  const history = usePromptHistory();
  const { settings, update, reset } = useSettings();

  const [expectedOutput, setExpectedOutput] = useState(DEFAULT_EXPECTED_OUTPUT_TOKENS);
  const [requests, setRequests] = useState(1);

  const selected = useMemo(() => pickDefaultModel(models, settings.modelId), [models, settings.modelId]);
  const selectedId = selected?.id ?? null;
  const setSelectedId = useCallback((id: string) => update({ modelId: id }), [update]);

  const tokens = useTokenizer(text, selected);
  const tokenCount = tokens.result?.tokenCount ?? null;

  const debouncedText = useDebouncedValue(text, 250);
  const analysis = useMemo(() => analyzePrompt(debouncedText), [debouncedText]);

  // Comparison set: the user's curated list, or popular defaults that exist in the live catalogue.
  const comparisonIds = useMemo(
    () => settings.comparisonIds ?? defaultComparisonIds(models),
    [settings.comparisonIds, models],
  );
  const comparisonModels = useMemo(() => {
    const byId = new Map(models.map((m) => [m.id, m]));
    return comparisonIds.flatMap((id) => {
      const m = byId.get(id);
      return m ? [m] : [];
    });
  }, [comparisonIds, models]);
  const comparison = useComparisonCounts(debouncedText, comparisonModels);

  const addToComparison = useCallback(
    (id: string) => update({ comparisonIds: [...new Set([...comparisonIds, id])] }),
    [comparisonIds, update],
  );
  const removeFromComparison = useCallback(
    (id: string) => update({ comparisonIds: comparisonIds.filter((x) => x !== id) }),
    [comparisonIds, update],
  );

  const loadFromHistory = (entry: PromptHistoryEntry) => {
    setText(entry.prompt);
    setExpectedOutput(entry.expectedOutputTokens);
    const model = findModelForHistory(entry, models);
    if (model) setSelectedId(model.id);
  };

  const storageNotice =
    history.status === "unavailable"
      ? "Browser storage is unavailable, so saved prompts won't persist after you leave."
      : history.status === "corrupt"
        ? "Saved prompts couldn't be read. A backup of the raw data was kept."
        : history.saveError
          ? "Couldn't write to browser storage. Your latest save is only kept until you leave."
          : history.droppedEntries > 0
            ? `${history.droppedEntries} invalid saved entr${history.droppedEntries === 1 ? "y was" : "ies were"} skipped.`
            : null;

  const isEmpty = text.trim().length === 0;
  const modelLabel = selected ? selected.name.replace(/^[^:]+:\s*/, "") : null;

  return (
    <div className="relative flex min-h-svh flex-col bg-black">
      <div aria-hidden="true" className="playground-glow pointer-events-none absolute inset-x-0 top-0 h-[560px]" />

      <PlaygroundHeader
        models={models}
        status={status}
        selectedId={selectedId}
        onSelectModel={setSelectedId}
        onRetry={() => void refresh()}
        settings={settings}
        onSettingsChange={update}
        onSettingsReset={reset}
      />

      <main className="relative mx-auto w-full max-w-[1600px] flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-10 lg:px-8">
        <div className="animate-fade-up mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-9">
          <div>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-fg sm:text-4xl">Prompt Playground</h1>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-fg-2">
              Analyze tokens, understand context and estimate the cost of your prompts.
            </p>
          </div>
          <CatalogueStatus
            catalogue={{ models, meta: catalogue.meta, status, error: catalogue.error }}
            onRetry={() => void refresh()}
          />
        </div>

        {/* Mobile model selector (the header one is hidden below md). */}
        <div className="animate-fade-up mb-5 md:hidden">
          <p className="mb-2 font-mono text-[11px] tracking-wider text-fg-2 uppercase">Select AI model</p>
          <ModelSelector
            models={models}
            status={status}
            value={selectedId}
            onChange={setSelectedId}
            onRetry={() => void refresh()}
            align="start"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-8 lg:grid-cols-12">
          <BentoCard
            flush
            delay={40}
            className="p-5 md:col-span-8 md:p-6 lg:col-span-7 lg:row-span-2 lg:min-h-[440px]"
          >
            <PromptEditor
              value={text}
              onChange={setText}
              stats={stats}
              tokenCount={tokenCount}
              indicator={tokens.indicator}
              encoding={tokens.result?.encoding ?? null}
              onSave={(title) =>
                history.save({ title, prompt: text, modelId: selectedId, expectedOutputTokens: expectedOutput })
              }
            />
            <TokenVisualizer
              result={tokens.result}
              indicator={tokens.indicator}
              error={tokens.error}
              showBoundaries={settings.showBoundaries}
              modelLabel={modelLabel}
            />
          </BentoCard>

          <ContextWindow
            model={selected}
            inputTokens={tokenCount}
            estimated={tokens.result?.accuracy !== "exact"}
            reservedOutputTokens={expectedOutput}
            isEmpty={isEmpty}
            delay={100}
            className="md:col-span-4 lg:col-span-5"
          />

          <CostEstimator
            model={selected}
            inputTokens={tokenCount}
            inputAccuracy={tokens.result?.accuracy ?? null}
            expectedOutputTokens={expectedOutput}
            onExpectedOutputChange={setExpectedOutput}
            requests={requests}
            onRequestsChange={setRequests}
            delay={160}
            className="md:col-span-4 lg:col-span-5"
          />

          <ModelComparison
            catalogue={models}
            status={status}
            models={comparisonModels}
            counts={comparison.counts}
            pending={comparison.pending}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onAdd={addToComparison}
            onRemove={removeFromComparison}
            onResetSet={() => update({ comparisonIds: null })}
            isCustomSet={settings.comparisonIds !== null}
            expectedOutputTokens={expectedOutput}
            requestCount={1}
            compact={settings.compactTable}
            delay={220}
            className="md:col-span-8 lg:col-span-6"
          />

          <PromptInsights analysis={analysis} delay={280} className="md:col-span-4 lg:col-span-3" />

          <PromptHistory
            history={history.entries}
            onLoad={loadFromHistory}
            onRename={history.rename}
            onDelete={history.remove}
            onClear={history.clear}
            storageNotice={storageNotice}
            delay={340}
            className="md:col-span-4 lg:col-span-3"
          />
        </div>

        <p className="mt-8 text-center text-xs leading-relaxed text-fg-2">
          Model data and prices come from OpenRouter&apos;s public catalogue and are reference prices. Token counts are
          exact only where marked; otherwise they are estimates. Prompts are tokenized in your browser and never sent
          anywhere.
        </p>
      </main>
    </div>
  );
}
