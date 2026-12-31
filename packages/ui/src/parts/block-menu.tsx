import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";

/** One thing the menu can do. */
export interface BlockChoice {
  id: string;
  /** Choices with the same group stand under one heading. */
  group: string;
  label: string;
  /** A few words at the right, such as the kind of an item. */
  hint?: string;
  mark: ReactNode;
  /** Other words that find it. */
  words?: string;
  /** The characters that make the same block by typing. */
  keys?: string;
}
/** The choices that the typed letters find: names that start with them first, and each group kept together. Twelve at most. */
export function findBlocks<T extends BlockChoice>(items: T[], typed: string): T[] {
  const letters = typed.trim().toLowerCase();
  const starts = (c: T) => Number(c.label.toLowerCase().startsWith(letters));
  const found = items
    .filter((c) => `${c.label} ${c.words ?? ""}`.toLowerCase().includes(letters))
    .sort((a, b) => starts(b) - starts(a));
  const groups = [...new Set(found.map((c) => c.group))];
  return found
    .sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group))
    .slice(0, letters ? 12 : undefined);
}

export interface BlockMenuProps<T extends BlockChoice> {
  items: T[];
  command: (choice: T) => void;
  /** The words somebody writes in. They keep the cursor, and their arrow keys, Enter and Tab move and pick in the menu. Without them the menu itself takes the keys. */
  field?: HTMLElement | null;
  /** Escape. The words stay. */
  onClose?: () => void;
}
/** The list that opens in a page after "/", to add a block, or after "@", to link to something. */
export function BlockMenu<T extends BlockChoice>({ items, command, field, onClose }: BlockMenuProps<T>) {
  const words = useWords().page;
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<string>();
  const at = Math.max(
    0,
    items.findIndex((c) => c.id === current),
  );
  const line = (i: number) => `${id}-${i}`;
  const ids = items.map((c) => c.id).join();
  // biome-ignore lint/correctness/useExhaustiveDependencies: a list that changed starts at its first line
  useEffect(() => setCurrent(undefined), [ids]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the line in use is brought into view when it changes
  useEffect(() => {
    box.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
  }, [at, ids]);

  const keys = (e: { key: string; preventDefault: () => void; stopPropagation: () => void }) => {
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    const choice = items[at];
    if (move && items.length) setCurrent(items[(at + move + items.length) % items.length]?.id);
    else if ((e.key === "Enter" || e.key === "Tab") && choice) command(choice);
    else if (e.key === "Escape" && onClose) onClose();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  const latest = useRef(keys);
  latest.current = keys;
  useEffect(() => {
    if (!field) return;
    const press = (e: KeyboardEvent) => latest.current(e);
    field.addEventListener("keydown", press, true);
    return () => field.removeEventListener("keydown", press, true);
  }, [field]);
  const active = items.length ? `${id}-${at}` : undefined;
  // The cursor stays in the words, so they say which line of the menu is the current one.
  useEffect(() => {
    if (!field || !active) return;
    field.setAttribute("aria-controls", id);
    field.setAttribute("aria-activedescendant", active);
    return () => {
      field.removeAttribute("aria-controls");
      field.removeAttribute("aria-activedescendant");
    };
  }, [field, id, active]);

  if (!items.length)
    return (
      <div
        role="status"
        className="mg-pop w-64 rounded-overlay border border-border bg-popover p-3 text-meta text-muted-foreground shadow-overlay"
      >
        {words.noBlocks}
      </div>
    );
  const groups = [...new Set(items.map((c) => c.group))];
  return (
    <div
      ref={box}
      id={id}
      role="listbox"
      aria-label={words.blocks}
      aria-activedescendant={field ? undefined : active}
      tabIndex={field ? -1 : 0}
      onKeyDown={field ? undefined : keys}
      className="mg-pop max-h-[330px] w-[300px] overflow-y-auto rounded-overlay border border-border bg-popover p-1.5 text-ui text-foreground shadow-overlay"
    >
      {groups.map((group) => (
        <div key={group} role="group" aria-label={group}>
          <div aria-hidden="true" className="px-2 pt-2 pb-1 text-tiny font-medium text-muted-foreground">
            {group}
          </div>
          {items.map(
            (c, i) =>
              c.group === group && (
                <div
                  key={c.id}
                  id={line(i)}
                  role="option"
                  aria-selected={i === at}
                  tabIndex={-1}
                  onPointerMove={() => i !== at && setCurrent(c.id)}
                  onMouseDown={(e) => {
                    // The cursor stays in the words.
                    e.preventDefault();
                    command(c);
                  }}
                  className={cn(
                    "flex w-full cursor-default items-center gap-2.5 rounded-control px-2 py-1.5 pointer-coarse:min-h-11",
                    i === at && "bg-nav-active",
                  )}
                >
                  <span className="grid size-6 shrink-0 place-items-center text-muted-foreground">
                    {c.mark}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{c.label}</span>
                  {c.hint && (
                    <span className="max-w-32 truncate text-meta text-muted-foreground">{c.hint}</span>
                  )}
                  {c.keys && <span className="font-mono text-tiny text-muted-foreground">{c.keys}</span>}
                </div>
              ),
          )}
        </div>
      ))}
    </div>
  );
}
