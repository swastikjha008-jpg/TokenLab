"use client";

import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { TokenLabLogo } from "@/components/shared/logo";
import { buttonVariants } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { ModelSelector } from "@/components/playground/model-selector";
import { SettingsPopover } from "@/components/playground/settings-popover";
import type { PlaygroundSettings } from "@/hooks/use-settings";
import type { CatalogueStatus } from "@/hooks/use-models";
import { GITHUB_URL } from "@/lib/config";
import type { Model } from "@/types/model";

interface PlaygroundHeaderProps {
  models: Model[];
  status: CatalogueStatus;
  selectedId: string | null;
  onSelectModel: (id: string) => void;
  onRetry: () => void;
  settings: PlaygroundSettings;
  onSettingsChange: (patch: Partial<PlaygroundSettings>) => void;
  onSettingsReset: () => void;
}

function GithubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.02 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

export function PlaygroundHeader({
  models,
  status,
  selectedId,
  onSelectModel,
  onRetry,
  settings,
  onSettingsChange,
  onSettingsReset,
}: PlaygroundHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-black/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" aria-label="TokenLab home" className="rounded-lg">
            <TokenLabLogo />
          </Link>
          <ChevronRight aria-hidden="true" className="hidden size-4 text-fg-3 sm:block" />
          <span className="hidden truncate text-sm text-fg-2 sm:block">Prompt Playground</span>
          <Tooltip content="Back to home" side="bottom" className="ml-1 hidden md:inline-flex">
            <Link href="/" aria-label="Back to home" className={buttonVariants({ variant: "ghost", size: "icon" })}>
              <Home className="size-4" aria-hidden="true" />
            </Link>
          </Tooltip>
        </div>

        <div className="flex items-center gap-2">
          <ModelSelector
            models={models}
            status={status}
            value={selectedId}
            onChange={onSelectModel}
            onRetry={onRetry}
            className="hidden w-[280px] md:block lg:w-[320px]"
          />
          {GITHUB_URL && (
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TokenLab on GitHub"
              className={buttonVariants({ variant: "outline", size: "icon" })}
            >
              <GithubMark className="size-4" />
            </a>
          )}
          <SettingsPopover settings={settings} onChange={onSettingsChange} onReset={onSettingsReset} />
        </div>
      </div>
    </header>
  );
}
