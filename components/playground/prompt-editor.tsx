"use client";

import { Bookmark, ClipboardPaste, Copy, Check, Eraser, Sparkles } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AccuracyBadge } from "@/components/shared/accuracy-badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip } from "@/components/ui/tooltip";
import { EXAMPLE_PROMPTS } from "@/data/example-prompts";
import type { TextStats } from "@/hooks/use-prompt";
import type { TokenAccuracyIndicator } from "@/hooks/use-tokenizer";
import { MAX_PROMPT_CHARS } from "@/lib/constants";
import { defaultTitle } from "@/lib/storage";
import { formatNumber } from "@/lib/utils";

interface PromptEditorProps {
  value: string;
  onChange: (value: string) => void;
  stats: TextStats;
  tokenCount: number | null;
  indicator: TokenAccuracyIndicator;
  encoding: string | null;
  onSave: (title: string) => void;
}

/** A boolean that flips on and auto-resets, for transient "Copied" feedback. */
function useTransientFlag(ms = 1600) {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const trigger = useCallback(() => {
    setOn(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), ms);
  }, [ms]);

  return [on, trigger] as const;
}

function ToolbarButton({
  label,
  icon,
  onClick,
  disabled,
  active,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
}) {
  return (
    <Tooltip content={label}>
      <Button
        variant="subtle"
        size="sm"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className="gap-1.5 px-2.5 sm:px-3"
      >
        {icon}
        <span className="hidden xl:inline">{active ? "Done" : label.split(" ")[0]}</span>
      </Button>
    </Tooltip>
  );
}

export function PromptEditor({
  value,
  onChange,
  stats,
  tokenCount,
  indicator,
  encoding,
  onSave,
}: PromptEditorProps) {
  const textareaId = useId();
  const statsId = useId();
  const titleFieldId = useId();

  const [copied, flashCopied] = useTransientFlag();
  const [note, setNote] = useState<string | null>(null);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [saveOpen, setSaveOpen] = useState(false);
  const [title, setTitle] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isEmpty = value.trim().length === 0;
  const tooLarge = value.length > MAX_PROMPT_CHARS;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      flashCopied();
    } catch {
      setNote("Clipboard access was blocked by the browser.");
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        onChange(text);
        setNote(null);
        textareaRef.current?.focus();
      }
    } catch {
      setNote("Clipboard access was blocked — paste with Ctrl/⌘ + V instead.");
    }
  };

  const handleExample = () => {
    onChange(EXAMPLE_PROMPTS[exampleIndex % EXAMPLE_PROMPTS.length].text);
    setExampleIndex((i) => (i + 1) % EXAMPLE_PROMPTS.length);
    setNote(null);
  };

  const handleClear = () => {
    onChange("");
    setNote(null);
    textareaRef.current?.focus();
  };

  const openSave = () => {
    setTitle(defaultTitle(value));
    setSaveOpen(true);
  };

  const confirmSave = () => {
    onSave(title);
    setSaveOpen(false);
  };

  const statItems = [
    { label: "Characters", value: formatNumber(stats.characters) },
    { label: "Words", value: formatNumber(stats.words) },
    { label: "Lines", value: formatNumber(stats.lines) },
  ];

  return (
    <div className="flex min-w-0 flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold tracking-tight text-fg">Prompt Input</h3>
          <p className="mt-0.5 text-[13px] text-fg-2">Write or paste a prompt to begin analyzing it.</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <ToolbarButton label="Load example" icon={<Sparkles className="size-3.5" aria-hidden="true" />} onClick={handleExample} />
          <ToolbarButton label="Paste text" icon={<ClipboardPaste className="size-3.5" aria-hidden="true" />} onClick={handlePaste} />
          <ToolbarButton
            label={copied ? "Copied" : "Copy prompt"}
            active={copied}
            icon={copied ? <Check className="size-3.5 text-success" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            onClick={handleCopy}
            disabled={isEmpty}
          />
          <ToolbarButton label="Clear prompt" icon={<Eraser className="size-3.5" aria-hidden="true" />} onClick={handleClear} disabled={value.length === 0} />
          <ToolbarButton label="Save prompt" icon={<Bookmark className="size-3.5" aria-hidden="true" />} onClick={openSave} disabled={isEmpty} />
        </div>
      </div>

      <label htmlFor={textareaId} className="sr-only">
        Prompt text
      </label>
      <Textarea
        ref={textareaRef}
        id={textareaId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Write or paste a prompt to begin analyzing it…"
        spellCheck={false}
        aria-describedby={statsId}
        rows={9}
        className="min-h-[220px]"
      />

      {note && (
        <p role="status" className="mt-2 text-xs text-warning">
          {note}
        </p>
      )}
      {tooLarge && (
        <p role="alert" className="mt-2 text-xs text-warning">
          This prompt is over the {formatNumber(MAX_PROMPT_CHARS)}-character analysis limit, so token counts are
          unavailable. Your text is kept.
        </p>
      )}

      <dl id={statsId} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {statItems.map((item) => (
          <div key={item.label} className="rounded-lg border border-white/[0.06] bg-white/[0.025] px-3 py-2">
            <dt className="truncate font-mono text-[10.5px] tracking-wider text-fg-2 uppercase">{item.label}</dt>
            <dd className="mt-0.5 font-mono text-base font-medium text-fg tabular-nums">{item.value}</dd>
          </div>
        ))}
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.025] px-3 py-2">
          <dt className="flex items-center justify-between gap-2 font-mono text-[10.5px] tracking-wider text-fg-2 uppercase">
            Tokens
          </dt>
          <dd className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono text-base font-medium text-fg tabular-nums">
              {tokenCount === null ? "—" : `${indicator === "verified" ? "" : "~"}${formatNumber(tokenCount)}`}
            </span>
          </dd>
        </div>
      </dl>
      <div className="mt-2 flex justify-end">
        <AccuracyBadge indicator={indicator} encoding={encoding} />
      </div>

      <Dialog
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Save prompt"
        description="Prompts are stored in this browser only."
        footer={
          <>
            <Button variant="ghost" onClick={() => setSaveOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={confirmSave}>
              <span className="relative z-10">Save</span>
            </Button>
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            confirmSave();
          }}
        >
          <label htmlFor={titleFieldId} className="mb-2 block text-sm font-medium text-fg">
            Title
          </label>
          <Input
            id={titleFieldId}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled prompt"
            maxLength={80}
            autoFocus
          />
        </form>
      </Dialog>
    </div>
  );
}
