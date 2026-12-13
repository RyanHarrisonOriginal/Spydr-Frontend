import { useMemo, useState } from "react";
import { ChevronDown, Search, Users } from "lucide-react";
import type { PersonNode } from "@/domain/spydr/utils/types";
import {
  formatPerson,
  personDisplayName,
} from "@/domain/spydr/utils/projectPersonas";
import { PersonAvatar } from "@/domain/spydr/features/people/components/PersonIdentity";
import { useCurrentUserPerson } from "@/domain/spydr/features/people/context/CurrentUserPersonContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface WorkPersonPickerProps {
  people: PersonNode[];
  selectedPersonId: string | null;
  pending?: boolean;
  onSelect(personId: string | null): void;
  onAddPerson?(): void;
  /** Label when no person is selected. */
  everyoneLabel?: string;
  dialogTitle?: string;
  /** Prefix for the button's accessible name, e.g. "Owner". */
  ariaLabel?: string;
}

function matchesQuery(person: PersonNode, query: string) {
  if (!query) return true;
  const haystack = [
    personDisplayName(person),
    person.details?.email,
    person.details?.title,
    person.details?.organization,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

export function WorkPersonPicker({
  people,
  selectedPersonId,
  pending = false,
  onSelect,
  onAddPerson,
  everyoneLabel = "Everyone",
  dialogTitle = "Whose work",
  ariaLabel,
}: WorkPersonPickerProps) {
  const { currentUserPersonId, isMe } = useCurrentUserPerson();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selectedPerson =
    people.find((person) => person.id === selectedPersonId) ?? null;
  const normalizedQuery = query.trim().toLowerCase();

  const orderedPeople = useMemo(() => {
    return [...people]
      .filter((person) => matchesQuery(person, normalizedQuery))
      .sort((left, right) => {
        const leftIsMe = isMe(left);
        const rightIsMe = isMe(right);
        if (leftIsMe && !rightIsMe) return -1;
        if (!leftIsMe && rightIsMe) return 1;
        return formatPerson(left, currentUserPersonId).label.localeCompare(
          formatPerson(right, currentUserPersonId).label
        );
      });
  }, [currentUserPersonId, isMe, normalizedQuery, people]);

  const label = pending
    ? "Your work"
    : selectedPerson
      ? formatPerson(selectedPerson, currentUserPersonId).label
      : everyoneLabel;

  const choose = (personId: string | null) => {
    onSelect(personId);
    setOpen(false);
    setQuery("");
  };

  return (
    <>
      <button
        type="button"
        disabled={pending}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel ? `${ariaLabel}, ${label}` : undefined}
        onClick={() => setOpen(true)}
        className="inline-flex h-[30px] max-w-[12rem] min-w-0 items-center gap-1.5 rounded-lg border border-[#1A1D23] bg-[var(--control)] px-2.5 text-[13px] text-[var(--fg)] transition-colors hover:bg-[var(--surface-hover)] disabled:opacity-60"
      >
        {selectedPerson ? (
          <PersonAvatar person={selectedPerson} size="sm" className="h-4 w-4 text-[8px]" />
        ) : (
          <Users className="h-3.5 w-3.5 text-muted-foreground" />
        )}
        <span className="min-w-0 truncate">{label}</span>
        <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />
      </button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setQuery("");
        }}
      >
        <DialogContent className="gap-3 p-4 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">{dialogTitle}</DialogTitle>
          </DialogHeader>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search people…"
              className="pl-9 shadow-none"
              autoFocus
            />
          </div>
          <div className="max-h-[min(24rem,50vh)] space-y-0.5 overflow-y-auto">
            {!normalizedQuery ? (
              <button
                type="button"
                onClick={() => choose(null)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-muted/50",
                  !selectedPersonId && "bg-muted/40"
                )}
              >
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="flex-1">{everyoneLabel}</span>
              </button>
            ) : null}
            {orderedPeople.length === 0 ? (
              <p className="px-2 py-6 text-center text-[12px] text-muted-foreground">
                No people match “{query.trim()}”
              </p>
            ) : (
              orderedPeople.map((person) => {
                const selected = selectedPersonId === person.id;
                const { label: personLabel } = formatPerson(
                  person,
                  currentUserPersonId
                );
                return (
                  <div
                    key={person.id}
                    className={cn(
                      "flex items-center gap-1 rounded-sm",
                      selected && "bg-muted/40"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => choose(person.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left text-[13px]"
                    >
                      <PersonAvatar person={person} size="sm" />
                      <span className="min-w-0 flex-1 truncate">{personLabel}</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
          {onAddPerson ? (
            <div className="flex justify-end border-t border-border/60 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-[12px]"
                onClick={() => {
                  setOpen(false);
                  onAddPerson();
                }}
              >
                Add person
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
