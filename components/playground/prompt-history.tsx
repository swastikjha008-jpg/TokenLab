"use client";

import { History, Trash2 } from "lucide-react";
import { useState } from "react";
import { BentoCard } from "@/components/shared/bento-card";
import { EmptyState } from "@/components/shared/empty-state";
import { HistoryItem } from "@/components/shared/history-item";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { PromptHistoryEntry } from "@/types/prompt";

interface PromptHistoryProps {
  history: PromptHistoryEntry[];
  onLoad: (item: PromptHistoryEntry) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
  /** Browser storage state; surfaced so persistence problems are never silent. */
  storageNotice?: string | null;
  className?: string;
  delay?: number;
}

export function PromptHistory({
  history,
  onLoad,
  onRename,
  onDelete,
  onClear,
  storageNotice,
  className,
  delay,
}: PromptHistoryProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <BentoCard
      title="Prompt History"
      description="Saved in this browser only."
      icon={<History className="size-4" aria-hidden="true" />}
      action={
        history.length > 0 ? (
          <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(true)} className="gap-1.5">
            <Trash2 className="size-3.5" aria-hidden="true" />
            Clear
          </Button>
        ) : undefined
      }
      className={className}
      delay={delay}
    >
      {storageNotice && (
        <p role="status" className="mb-3 rounded-lg border border-warning/30 bg-warning/[0.07] px-3 py-2 text-xs leading-snug text-warning">
          {storageNotice}
        </p>
      )}
      {history.length === 0 ? (
        <EmptyState
          icon={<History className="size-4" aria-hidden="true" />}
          title="No saved prompts"
          description="Use “Save prompt” in the editor to keep a prompt here."
        />
      ) : (
        <ul className="-mr-1 flex max-h-[420px] flex-col gap-2 overflow-y-auto pr-1">
          {history.map((item) => (
            <HistoryItem key={item.id} item={item} onLoad={onLoad} onRename={onRename} onDelete={onDelete} />
          ))}
        </ul>
      )}

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Clear prompt history?"
        description={`This permanently removes ${history.length} saved prompt${history.length === 1 ? "" : "s"} from this browser.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="outline"
              className="border-[#f87171]/40 text-[#f87171] hover:border-[#f87171] hover:bg-[#f87171]/10"
              onClick={() => {
                onClear();
                setConfirmOpen(false);
              }}
            >
              Clear history
            </Button>
          </>
        }
      />
    </BentoCard>
  );
}
