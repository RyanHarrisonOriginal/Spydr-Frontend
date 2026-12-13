import { Search, Smile, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  PROJECT_PLACEHOLDER_EMOJI,
  TASK_PLACEHOLDER_EMOJI,
  filterEmojiCatalog,
  normalizeEmojiInput,
  resolveStoredEmoji,
} from "@/domain/spydr/utils/emoji";
import { cn } from "@/lib/utils";

interface EmojiPickerProps {
  value: string | null | undefined;
  disabled?: boolean;
  ariaLabel: string;
  size?: "sm" | "md";
  /** Picks the empty-state emoji when placeholder is "emoji". */
  kind?: "project" | "task";
  /**
   * Empty-value display: generic emoji (default), smile icon, or blank hit target.
   * Placeholders are display-only and never overwrite a stored emoji.
   */
  placeholder?: "emoji" | "icon" | "none";
  onChange(emoji: string | null): void;
}

export function EmojiPicker({
  value,
  disabled = false,
  ariaLabel,
  size = "sm",
  kind = "project",
  placeholder = "emoji",
  onChange,
}: EmojiPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  // Prefer any stored emoji over placeholders — placeholders are never written back.
  const emoji = resolveStoredEmoji(value);
  const placeholderEmoji =
    kind === "task" ? TASK_PLACEHOLDER_EMOJI : PROJECT_PLACEHOLDER_EMOJI;
  const matches = useMemo(() => filterEmojiCatalog(query), [query]);
  const pastedEmoji = normalizeEmojiInput(query);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const frame = requestAnimationFrame(() => {
      searchRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const pickEmoji = (next: string) => {
    onChange(next);
    setOpen(false);
    setQuery("");
  };

  const clearEmoji = () => {
    onChange(null);
    setOpen(false);
    setQuery("");
  };

  const commitSearch = () => {
    if (pastedEmoji) {
      pickEmoji(pastedEmoji);
      return;
    }
    if (matches.length === 1) {
      pickEmoji(matches[0].emoji);
    }
  };

  return (
    <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <button
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          className={cn(
            "grid shrink-0 place-items-center rounded-md transition-colors",
            "hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20",
            "disabled:cursor-not-allowed disabled:opacity-50",
            size === "md" ? "h-9 w-9 text-lg" : "h-7 w-7 text-sm"
          )}
          onClick={(event) => event.stopPropagation()}
        >
          {emoji ? (
            <span aria-hidden className="leading-none">
              {emoji}
            </span>
          ) : placeholder === "emoji" ? (
            <span
              aria-hidden
              className={cn(
                "leading-none opacity-40",
                size === "md" ? "text-lg" : "text-sm"
              )}
            >
              {placeholderEmoji}
            </span>
          ) : placeholder === "icon" ? (
            <Smile
              className={cn(
                "h-3.5 w-3.5 text-muted-foreground/70",
                size === "md" && "h-4 w-4"
              )}
            />
          ) : null}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="z-[120] w-[18rem] overflow-hidden border-white/10 p-2"
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-1.5 pb-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                event.stopPropagation();
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitSearch();
                }
              }}
              onClick={(event) => event.stopPropagation()}
              placeholder="Search or paste emoji"
              aria-label={`${ariaLabel} search`}
              className="h-8 pl-8 text-[12px] shadow-none"
            />
          </div>
          <button
            type="button"
            onClick={clearEmoji}
            disabled={!emoji}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
            aria-label="Remove emoji"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="max-h-[14rem] overflow-y-auto overflow-x-hidden">
          {matches.length === 0 ? (
            <p className="px-1 py-6 text-center text-[12px] text-muted-foreground">
              No emoji match “{query.trim()}”
            </p>
          ) : (
            <div className="grid grid-cols-8 gap-0.5">
              {matches.map((entry) => {
                const isSelected = entry.emoji === emoji;
                return (
                  <button
                    key={`${entry.emoji}-${entry.keywords[0] ?? "custom"}`}
                    type="button"
                    onClick={() => pickEmoji(entry.emoji)}
                    className={cn(
                      "grid h-7 w-7 place-items-center rounded-md text-base leading-none",
                      "transition-colors hover:bg-muted/60",
                      isSelected && "bg-muted"
                    )}
                    aria-label={
                      entry.keywords[0]
                        ? `Use ${entry.keywords[0]} ${entry.emoji}`
                        : `Use ${entry.emoji}`
                    }
                    title={entry.keywords.slice(0, 3).join(", ") || entry.emoji}
                  >
                    {entry.emoji}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
