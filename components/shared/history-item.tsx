"use client";

import { Check, Pencil, Trash2, Undo2, X } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatNumber } from "@/lib/utils";
import type { PromptHistoryEntry } from "@/types/prompt";

interface HistoryItemProps {
  item: PromptHistoryEntry;
  onLoad: (item: PromptHistoryEntry) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

const DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function HistoryItem({ item, onLoad, onRename, onDelete }: HistoryItemProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.title);
  const inputId = useId();

  const commit = () => {
    if (draft.trim()) onRename(item.id, draft);
    setEditing(false);
  };

  const preview = item.prompt.replace(/\s+/g, " ").trim();

  return (
    <li className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 transition-colors hover:border-white/[0.12]">
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            commit();
          }}
          className="flex items-center gap-1.5"
        >
          <label htmlFor={inputId} className="sr-only">
            Prompt title
          </label>
          <Input
            id={inputId}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setDraft(item.title);
                setEditing(false);
              }
            }}
            maxLength={80}
            autoFocus
            className="h-8 text-[13px]"
          />
          <Button type="submit" variant="subtle" size="icon" aria-label="Save title" className="size-8">
            <Check className="size-3.5" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Cancel rename"
            className="size-8"
            onClick={() => {
              setDraft(item.title);
              setEditing(false);
            }}
          >
            <X className="size-3.5" aria-hidden="true" />
          </Button>
        </form>
      ) : (
        <p className="truncate text-[13px] font-medium text-fg">{item.title}</p>
      )}

      <p className="mt-1 line-clamp-2 font-mono text-[11.5px] leading-snug break-words text-fg-2">{preview}</p>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <p className="min-w-0 truncate font-mono text-[10.5px] text-fg-3">
          <time dateTime={item.createdAt}>{DATE.format(new Date(item.createdAt))}</time>
          {" · "}
          {formatNumber(item.prompt.length)} chars
        </p>
        <div className="flex shrink-0 items-center">
          <Button variant="ghost" size="icon" aria-label={`Load ${item.title}`} className="size-7" onClick={() => onLoad(item)}>
            <Undo2 className="size-3.5" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Rename ${item.title}`}
            className="size-7"
            onClick={() => {
              setDraft(item.title);
              setEditing(true);
            }}
          >
            <Pencil className="size-3.5" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete ${item.title}`}
            className="size-7 hover:text-[#f87171]"
            onClick={() => onDelete(item.id)}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </li>
  );
}
