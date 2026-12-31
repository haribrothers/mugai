import { useEffect, useId, useRef, useState } from "react";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { Dialog, DialogContent, DialogTitle } from "#ui/dialog";
import { ItemMark, type MarkedItem } from "./item-mark";

export interface PickerItem extends MarkedItem {
  id: string;
  name: string;
  /** At the end of the row in place of its kind, such as an issue's key. */
  end?: string;
}
export interface ItemPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Runs with the id of the thing. The picker then closes itself. */
  onPick: (id: string) => void;
  /** The question, shown in the empty field: "Which canvas?", "Connect to…". */
  title: string;
  /** What to pick from, in the order it shows: what was opened last comes first. */
  items: readonly PickerItem[];
  /** Runs with what is typed, and with "" when it closes. The caller then gives other `items`. Left out, the picker looks through the names itself. */
  onSearch?: (typed: string) => void;
  /** A sentence at the foot: what to know before picking. */
  note?: string;
  /** Says that there is nothing to pick from yet. With a name and a way to make the first one it also shows a button. */
  none?: { name?: string; make?: () => void };
  /** Gives the reason when a thing can't be picked. The picker shows it and stays open. */
  refuse?: (id: string) => string | undefined;
}

const most = 30;

/** Finds one thing by its name. */
export function ItemPicker(props: ItemPickerProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange} size="md" adaptive="dialog">
      <DialogContent closeButton={false} className="gap-0 p-0">
        <Finder {...props} />
      </DialogContent>
    </Dialog>
  );
}

/** Lives only while the dialog is open, so what was typed is gone the next time. */
function Finder({ onOpenChange, onPick, title, items, onSearch, note, none, refuse }: ItemPickerProps) {
  const words = useWords();
  const [typed, setTyped] = useState("");
  const [at, setAt] = useState(0);
  const [why, setWhy] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const id = useId();

  const asked = typed.trim().toLowerCase();
  const found = onSearch || !asked ? items : items.filter((i) => i.name.toLowerCase().includes(asked));
  const list = found.slice(0, most);

  const search = useRef(onSearch);
  search.current = onSearch;
  useEffect(() => () => search.current?.(""), []);
  useEffect(() => {
    box.current?.querySelector(`[data-at="${at}"]`)?.scrollIntoView?.({ block: "nearest" });
  }, [at]);

  const type = (value: string) => {
    setTyped(value);
    setAt(0);
    setWhy("");
    onSearch?.(value);
  };
  const pick = (item?: PickerItem) => {
    if (!item) return;
    const reason = refuse?.(item.id);
    if (reason) return setWhy(reason);
    onPick(item.id);
    onOpenChange(false);
  };

  return (
    <>
      <DialogTitle className="sr-only">{title}</DialogTitle>
      <input
        // biome-ignore lint/a11y/noAutofocus: the dialog is a search, so its field has the cursor
        autoFocus
        value={typed}
        onChange={(e) => type(e.target.value)}
        placeholder={title}
        aria-label={title}
        role="combobox"
        aria-expanded="true"
        aria-controls={id}
        aria-activedescendant={list[at] && `${id}-${at}`}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setAt(clamp(at + (e.key === "ArrowDown" ? 1 : -1), 0, Math.max(0, list.length - 1)));
          }
          if (e.key === "Enter") {
            e.preventDefault();
            pick(list[at]);
          }
        }}
        className="h-12 w-full border-b border-border bg-transparent px-4 text-body outline-none placeholder:text-placeholder focus-visible:outline-none"
      />
      <div
        ref={box}
        id={id}
        role="listbox"
        aria-label={words.picker.list}
        className="max-h-80 overflow-y-auto p-1.5 empty:hidden"
      >
        {list.map((item, n) => (
          <button
            key={item.id}
            id={`${id}-${n}`}
            data-at={n}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={n === at}
            onPointerMove={() => at !== n && setAt(n)}
            onClick={() => pick(item)}
            className={cn(
              "flex h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-left text-ui pointer-coarse:h-touch-min",
              n === at && "bg-nav-active",
            )}
          >
            <ItemMark item={item} size={18} />
            <span className="flex-1 truncate">{item.name}</span>
            <span className="text-meta text-muted-foreground tabular-nums">
              {item.end ?? words.kinds[item.type]}
            </span>
          </button>
        ))}
      </div>
      {!list.length &&
        (none && !asked ? (
          <div className="px-3 py-6 text-center text-muted-foreground">
            <p>{words.picker.none}</p>
            {none.make && (
              <Button size="sm" variant="secondary" className="mt-3" onClick={none.make}>
                {none.name}
              </Button>
            )}
          </div>
        ) : (
          <p className="px-3 py-6 text-center text-muted-foreground">{words.picker.nothing(typed)}</p>
        ))}
      {note && <p className="border-t border-border px-4 py-2.5 text-meta text-muted-foreground">{note}</p>}
      {refuse && (
        <p
          role="alert"
          className={cn("text-ui text-danger-text", why && "border-t border-border px-4 py-2.5")}
        >
          {why}
        </p>
      )}
    </>
  );
}
