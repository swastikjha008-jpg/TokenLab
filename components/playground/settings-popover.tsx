"use client";

import { Settings2 } from "lucide-react";
import { useId } from "react";
import { Popover } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import type { PlaygroundSettings } from "@/hooks/use-settings";
import { cn } from "@/lib/utils";

interface SettingsPopoverProps {
  settings: PlaygroundSettings;
  onChange: (patch: Partial<PlaygroundSettings>) => void;
  onReset: () => void;
}

function Switch({
  checked,
  onCheckedChange,
  label,
  description,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-medium text-fg">
          {label}
        </label>
        <p className="mt-0.5 text-xs leading-snug text-fg-2">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors duration-200",
          checked ? "border-transparent bg-brand" : "border-line bg-field",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform duration-200",
            checked && "translate-x-5",
          )}
        />
      </button>
    </div>
  );
}

export function SettingsPopover({ settings, onChange, onReset }: SettingsPopoverProps) {
  return (
    <Popover label="Playground settings" icon={<Settings2 className="size-4" aria-hidden="true" />}>
      <h2 className="mb-4 text-sm font-semibold tracking-tight text-fg">Settings</h2>
      <div className="space-y-4">
        <Switch
          label="Token boundaries"
          description="Underline each segment in the token visualization."
          checked={settings.showBoundaries}
          onCheckedChange={(showBoundaries) => onChange({ showBoundaries })}
        />
        <Switch
          label="Compact comparison table"
          description="Tighter rows in the model comparison."
          checked={settings.compactTable}
          onCheckedChange={(compactTable) => onChange({ compactTable })}
        />
      </div>
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-xs leading-snug text-fg-2">
          Saved in this browser only. Reset also clears your model and comparison choices.
        </p>
        <Button size="sm" variant="ghost" onClick={onReset}>
          Reset
        </Button>
      </div>
    </Popover>
  );
}
