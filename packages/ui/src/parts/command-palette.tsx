import { CornerDownLeft, Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { PaletteEntry } from "#lib/commands";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Dialog, DialogContent, DialogTitle } from "#ui/dialog";
import { Kbd } from "#ui/kbd";
import { ItemMark } from "./item-mark";

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What to list for the typed words. `paletteList` puts it in order. */
  list: (typed: string) => readonly PaletteEntry[];
  /** Runs what was chosen, once the palette has closed itself. */
  onRun: (entry: PaletteEntry) => void;
}

/** One field that finds anything in the workspace and runs any command. */
export function CommandPalette(props: CommandPaletteProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange} size="md" adaptive="dialog">
      <DialogContent
        closeButton={false}
        className="top-[14vh]! w-[640px] max-w-[92vw] translate-y-0! gap-0 p-0"
      >
        <Finder {...props} />
      </DialogContent>
    </Dialog>
  );
}

/** Lives only while the dialog is open, so what was typed is gone the next time. */
function Finder({ onOpenChange, list, onRun }: CommandPaletteProps) {
  const words = useWords().commands;
  const [typed, setTyped] = useState("");
  const [at, setAt] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const entries = list(typed);
  const now = clamp(at, 0, Math.max(0, entries.length - 1));
  // Entries that stand together share a heading.
  const groups: { name: string; from: number; list: PaletteEntry[] }[] = [];
  entries.forEach((entry, from) => {
    const last = groups.at(-1);
    if (last?.name === entry.group) last.list.push(entry);
    else groups.push({ name: entry.group, from, list: [entry] });
  });
  useEffect(() => {
    // Going back to the first row also brings its heading back.
    if (now === 0) box.current?.scrollTo?.({ top: 0 });
    else box.current?.querySelector(`[data-at="${now}"]`)?.scrollIntoView?.({ block: "nearest" });
  }, [now]);
  const run = (entry?: PaletteEntry) => {
    if (!entry) return;
    onOpenChange(false);
    onRun(entry);
  };
  return (
    <>
      <DialogTitle className="sr-only">{words.title}</DialogTitle>
      <div className="flex items-center gap-3 border-b border-border px-4">
        <Search size={17} aria-hidden="true" className="text-muted-foreground" />
        <input
          // biome-ignore lint/a11y/noAutofocus: the dialog is a search, so its field has the cursor
          autoFocus
          value={typed}
          onChange={(e) => {
            setTyped(e.target.value);
            setAt(0);
          }}
          placeholder={words.hint}
          aria-label={words.label}
          role="combobox"
          aria-expanded={entries.length > 0}
          aria-controls={id}
          aria-activedescendant={entries[now] && `${id}-${now}`}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setAt(clamp(now + (e.key === "ArrowDown" ? 1 : -1), 0, Math.max(0, entries.length - 1)));
            }
            if (e.key === "Enter") {
              e.preventDefault();
              run(entries[now]);
            }
          }}
          className="h-13 min-w-0 flex-1 bg-transparent text-read outline-none placeholder:text-placeholder focus-visible:outline-none"
        />
      </div>
      {!entries.length && (
        <p role="status" className="px-5 py-10 text-center text-muted-foreground">
          {words.none(typed)}
        </p>
      )}
      <div
        ref={box}
        id={id}
        role="listbox"
        aria-label={words.results}
        className="max-h-[min(56vh,440px)] overflow-y-auto p-2 empty:hidden"
      >
        {groups.map((group) => (
          <div key={`${group.name}${group.from}`} role="group" aria-label={group.name}>
            <div
              aria-hidden="true"
              className="px-2.5 pt-2.5 pb-1 text-tiny font-medium text-muted-foreground"
            >
              {group.name}
            </div>
            {group.list.map((entry, n) => (
              <Row
                key={entry.id}
                id={`${id}-${group.from + n}`}
                at={group.from + n}
                entry={entry}
                on={group.from + n === now}
                onPoint={setAt}
                onRun={() => run(entry)}
              />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

interface RowProps {
  id: string;
  at: number;
  entry: PaletteEntry;
  /** It is the one that Enter runs. */
  on: boolean;
  onPoint: (at: number) => void;
  onRun: () => void;
}
function Row({ id, at, entry, on, onPoint, onRun }: RowProps) {
  return (
    <button
      id={id}
      data-at={at}
      type="button"
      role="option"
      tabIndex={-1}
      aria-selected={on}
      onPointerMove={() => !on && onPoint(at)}
      onClick={onRun}
      className={cn(
        "flex min-h-9 w-full items-center gap-3 rounded-control px-2.5 py-1.5 text-left pointer-coarse:min-h-touch-min",
        on && "bg-nav-active",
      )}
    >
      {entry.item ? (
        <ItemMark item={entry.item} size={18} />
      ) : (
        <span className="grid w-[18px] shrink-0 place-items-center text-muted-foreground" aria-hidden="true">
          {entry.mark}
        </span>
      )}
      <span className="max-w-3/5 shrink-0 truncate">{entry.label}</span>
      {entry.hint && (
        <span className="min-w-0 flex-1 truncate text-meta text-muted-foreground">{entry.hint}</span>
      )}
      <span className="ml-auto shrink-0">
        {entry.keys ? (
          <Kbd keys={entry.keys} />
        ) : (
          on && <CornerDownLeft size={14} aria-hidden="true" className="text-muted-foreground" />
        )}
      </span>
    </button>
  );
}
