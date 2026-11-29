"use client";

import { Check, ChevronsUpDown, Loader2, Plus, RefreshCw, Search, TriangleAlert } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ProviderLogo } from "@/components/shared/provider-logo";
import type { CatalogueStatus } from "@/hooks/use-models";
import { formatPerMillion } from "@/lib/formatters";
import { getProvider, groupByProvider } from "@/lib/providers";
import { cn, formatContext } from "@/lib/utils";
import type { Model } from "@/types/model";

/** Rendering cap: keeps a 400+ model catalogue snappy. Searching narrows it well below this. */
const MAX_RENDERED = 180;

interface ModelSelectorProps {
  models: Model[];
  status: CatalogueStatus;
  /** Selected model id ("select" variant). */
  value?: string | null;
  onChange: (id: string) => void;
  onRetry?: () => void;
  /** "select" picks the active model; "add" is a button that adds models to a list. */
  variant?: "select" | "add";
  /** Ids to mark as already added ("add" variant). */
  disabledIds?: ReadonlySet<string>;
  className?: string;
  align?: "start" | "end";
}

/** Searchable, provider-grouped combobox (ARIA 1.2 combobox + listbox). */
export function ModelSelector({
  models,
  status,
  value = null,
  onChange,
  onRetry,
  variant = "select",
  disabledIds,
  className,
  align = "end",
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const listId = `${baseId}-list`;
  const optionId = (id: string) => `${baseId}-opt-${id.replace(/[^a-zA-Z0-9_-]/g, "_")}`;

  const selected = value ? (models.find((m) => m.id === value) ?? null) : null;

  const { groups, flat, total, capped } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? models.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.id.toLowerCase().includes(q) ||
            getProvider(m.author).name.toLowerCase().includes(q),
        )
      : models;
    const shown = filtered.length > MAX_RENDERED ? filtered.slice(0, MAX_RENDERED) : filtered;
    // Keep the active selection reachable even when it falls outside the cap.
    const withSelected =
      selected && !q && !shown.includes(selected) && variant === "select" ? [selected, ...shown] : shown;
    const g = groupByProvider(withSelected);
    return {
      groups: g,
      flat: g.flatMap((x) => x.models),
      total: filtered.length,
      capped: filtered.length > MAX_RENDERED,
    };
  }, [models, query, selected, variant]);

  const activeModel = flat[Math.min(active, Math.max(0, flat.length - 1))];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open || !activeModel) return;
    document.getElementById(optionId(activeModel.id))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeModel?.id]);

  const openPanel = () => {
    setQuery("");
    const index = value ? models.findIndex((m) => m.id === value) : -1;
    // Only a rough start position; the list re-groups, so scrolling to the selection is done via activeModel.
    setActive(index > 0 && index < MAX_RENDERED ? 0 : 0);
    setOpen(true);
  };

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const choose = (model: Model) => {
    if (disabledIds?.has(model.id)) return;
    onChange(model.id);
    close(true);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (flat.length === 0 && event.key !== "Escape") return;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((i) => (i + 1) % flat.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive((i) => (i - 1 + flat.length) % flat.length);
        break;
      case "Home":
        event.preventDefault();
        setActive(0);
        break;
      case "End":
        event.preventDefault();
        setActive(flat.length - 1);
        break;
      case "Enter":
        event.preventDefault();
        if (activeModel) choose(activeModel);
        break;
      case "Escape":
        event.preventDefault();
        close(true);
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  /* Loading / unavailable states. */
  if (models.length === 0) {
    if (status === "loading") {
      return (
        <div
          role="status"
          className={cn(
            "flex h-10 items-center gap-2 rounded-[10px] border border-line bg-field px-3 text-sm text-fg-2",
            className,
          )}
        >
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          Loading models…
        </div>
      );
    }
    return (
      <div
        role="alert"
        className={cn(
          "flex h-10 items-center gap-2 rounded-[10px] border border-warning/30 bg-warning/[0.06] px-3 text-sm text-warning",
          className,
        )}
      >
        <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">Models unavailable</span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1 rounded text-fg underline underline-offset-2"
          >
            <RefreshCw aria-hidden="true" className="size-3" />
            Retry
          </button>
        )}
      </div>
    );
  }

  const isAdd = variant === "add";

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={isAdd ? "Add a model to the comparison" : `Select AI model. Current: ${selected?.name ?? "none"}`}
        onClick={() => (open ? close(false) : openPanel())}
        data-open={open}
        className={
          isAdd
            ? "inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-line px-3 text-[13px] text-fg-2 transition-colors hover:border-[#3d3d4b] hover:bg-white/[0.04] hover:text-fg data-[open=true]:border-[#3d3d4b] data-[open=true]:text-fg"
            : "group flex h-10 w-full min-w-0 items-center gap-2.5 rounded-[10px] border border-transparent bg-[linear-gradient(#0b0b10,#0b0b10)_padding-box,linear-gradient(135deg,rgba(120,184,249,0.7),rgba(86,103,255,0.7),rgba(77,47,249,0.7))_border-box] px-2.5 text-left text-sm text-fg transition-shadow hover:shadow-[0_0_24px_-6px_rgba(86,103,255,0.55)] data-[open=true]:shadow-[0_0_24px_-6px_rgba(86,103,255,0.55)]"
        }
      >
        {isAdd ? (
          <>
            <Plus aria-hidden="true" className="size-3.5" />
            Add model
          </>
        ) : (
          <>
            {selected ? (
              <>
                <ProviderLogo author={selected.author} />
                <span className="min-w-0 flex-1 truncate font-medium">{selected.name.replace(/^[^:]+:\s*/, "")}</span>
                <span className="hidden shrink-0 rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-fg-2 lg:inline">
                  {formatContext(selected.contextLength)}
                </span>
              </>
            ) : (
              <span className="flex-1 text-fg-2">Select a model</span>
            )}
            <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-fg-2" />
          </>
        )}
      </button>

      {open && (
        <div
          className={cn(
            "animate-pop absolute top-full z-50 mt-2 w-[min(420px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-surface shadow-[0_24px_80px_-16px_rgba(0,0,0,0.95)]",
            align === "end" ? "right-0" : "left-0",
          )}
        >
          <div className="flex items-center gap-2 border-b border-line px-3">
            <Search aria-hidden="true" className="size-4 shrink-0 text-fg-2" />
            <input
              ref={inputRef}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={activeModel ? optionId(activeModel.id) : undefined}
              aria-autocomplete="list"
              aria-label="Search models"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKeyDown}
              placeholder="Search models or providers…"
              autoComplete="off"
              spellCheck={false}
              className="h-11 w-full bg-transparent text-sm text-fg outline-none focus-visible:outline-none placeholder:text-fg-3"
            />
          </div>

          <div
            id={listId}
            role="listbox"
            aria-label="AI models"
            className="max-h-[min(360px,55vh)] overflow-y-auto p-1.5"
          >
            {flat.length === 0 && (
              <p className="px-3 py-6 text-center text-sm text-fg-2">No models match “{query}”.</p>
            )}
            {groups.map((group) => {
              const headingId = `${baseId}-g-${group.author.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
              return (
                <div key={group.author} role="group" aria-labelledby={headingId} className="pb-1">
                  <div
                    id={headingId}
                    className="sticky top-0 z-10 flex items-center gap-2 bg-surface px-2.5 pt-2 pb-1 font-mono text-[10.5px] tracking-[0.14em] text-fg-2 uppercase"
                  >
                    {group.provider.name}
                    <span className="text-fg-3">{group.models.length}</span>
                  </div>
                  {group.models.map((model) => {
                    const isActive = model.id === activeModel?.id;
                    const isSelected = !isAdd && model.id === value;
                    const added = disabledIds?.has(model.id) ?? false;
                    return (
                      <div
                        key={model.id}
                        id={optionId(model.id)}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={added || undefined}
                        onPointerMove={() => setActive(flat.indexOf(model))}
                        onClick={() => choose(model)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm",
                          added ? "cursor-not-allowed opacity-45" : "cursor-pointer",
                          isActive && !added && "bg-white/[0.07]",
                        )}
                      >
                        <ProviderLogo author={model.author} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-fg">{model.name.replace(/^[^:]+:\s*/, "")}</span>
                          <span className="block truncate font-mono text-[10.5px] text-fg-3">
                            {model.isFree
                              ? "Free"
                              : `${formatPerMillion(model.inputPricePerMillion)} in · ${formatPerMillion(model.outputPricePerMillion)} out`}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-fg-2">
                          {formatContext(model.contextLength)}
                        </span>
                        {isAdd ? (
                          added && <span className="shrink-0 font-mono text-[10px] text-fg-3">ADDED</span>
                        ) : (
                          <Check
                            aria-hidden="true"
                            className={cn("size-4 shrink-0 text-accent-2", !isSelected && "opacity-0")}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
            {capped && (
              <p className="px-3 py-2 text-center text-[11.5px] text-fg-2">
                Showing the first {MAX_RENDERED} of {total} models. Type to narrow the list.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2 text-[11px] text-fg-2">
            <span>OpenRouter catalogue · {models.length} text models</span>
            <span className="font-mono">↑↓ navigate · ↵ select</span>
          </div>
        </div>
      )}
    </div>
  );
}
