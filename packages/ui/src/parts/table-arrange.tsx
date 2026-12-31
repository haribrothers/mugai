import { GripVertical } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, type RefObject, useEffect, useRef, useState } from "react";
import { grab } from "#lib/grab";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { isApplePlatform } from "#ui/kbd";
import { Tooltip } from "#ui/tooltip";
import { columnIcons, type TableColumn } from "./table-parts";

/* Columns and rows are put in order by hand here. The order and the widths belong to the table, so every view and everybody sees the same. */
export const narrowest = 80;
export const widest = 800;
export const widthOf = (column: TableColumn) => column.width ?? 160;
/** A double click never makes a column wider than this. */
const fits = 480;

/** Where a row lands: behind the one above it, whatever is hidden in between, or before the first. */
export type RowPlace = { after: string } | { before: string };
export interface TableArrangeActs {
  onWiden: (column: string, width: number) => void;
  /** Puts a column before another one, or at the end. */
  onMoveColumn: (column: string, before: string | null) => void;
  onMoveRow: (row: string, to: RowPlace) => void;
}
/** The place at `at` among the rows one can see. */
export function rowPlace(others: readonly string[], at: number): RowPlace | undefined {
  const above = others[at - 1];
  const first = others[0];
  return above ? { after: above } : first ? { before: first } : undefined;
}

export type TableHold =
  | { kind: "width"; id: string; width: number }
  | { kind: "column" | "row"; id: string; x: number; y: number; line: number | null };

/** What the table view needs for dragging: what is held now, and what starts it. */
export function useArrange(
  box: RefObject<HTMLDivElement | null>,
  table: RefObject<HTMLTableElement | null>,
  { onWiden, onMoveColumn, onMoveRow }: TableArrangeActs,
) {
  const [hold, setHold] = useState<TableHold | null>(null);
  const all = (query: string) => [...(table.current?.querySelectorAll<HTMLElement>(query) ?? [])];
  const corner = () => table.current?.getBoundingClientRect() ?? new DOMRect();
  /** Keeps what was typed in a cell before the cell moves away. */
  const leave = () => {
    const on = document.activeElement;
    if (on instanceof HTMLElement && box.current?.contains(on)) on.blur();
  };
  /** Follows a press, and also the table as it scrolls under a pointer that stays still. */
  const follow = (e: PointerEvent, move: (x: number, y: number) => void, drop: () => void) => {
    const at = { x: e.clientX, y: e.clientY };
    const again = () => move(at.x, at.y);
    const el = box.current;
    grab(e, {
      onStart: () => {
        leave();
        el?.addEventListener("scroll", again);
      },
      onMove: (x, y) => {
        Object.assign(at, { x, y });
        move(x, y);
      },
      onEnd: (dropped) => {
        el?.removeEventListener("scroll", again);
        setHold(null);
        if (dropped) drop();
      },
    });
  };

  return {
    hold,
    width: (column: TableColumn) =>
      hold?.kind === "width" && hold.id === column.id ? hold.width : widthOf(column),
    /** The edge at the right of a column. */
    edge: (column: TableColumn) => (e: PointerEvent) => {
      if (e.button || !box.current) return;
      e.preventDefault();
      e.stopPropagation();
      const start = e.clientX + box.current.scrollLeft;
      const was = widthOf(column);
      let width = was;
      follow(
        e,
        (x) => {
          const by = x + (box.current?.scrollLeft ?? 0) - start;
          width = Math.round(clamp(was + by, narrowest, widest));
          setHold({ kind: "width", id: column.id, width });
        },
        () => width !== was && onWiden(column.id, width),
      );
    },
    /** As wide as the longest words that are on the screen now. */
    fit: (column: TableColumn) => {
      const at = all("thead th").findIndex((head) => head.dataset.column === column.id);
      const view = box.current?.getBoundingClientRect();
      if (at < 0 || !view) return;
      const cells = [
        all("thead th")[at],
        ...all("tr[data-row]")
          .filter((row) => {
            const r = row.getBoundingClientRect();
            return r.bottom > view.top && r.top < view.bottom;
          })
          .map((row) => row.children[at]),
      ];
      const need = Math.max(...cells.map((cell) => (cell instanceof HTMLElement ? wordsWidth(cell) : 0)));
      onWiden(column.id, clamp(Math.ceil(need) + 2, narrowest, fits));
    },
    /** A heading. The first column names the rows, so nothing comes before it. */
    head: (column: TableColumn) => (e: PointerEvent) => {
      if (e.button || e.pointerType === "touch" || !box.current) return;
      let before: string | null | undefined;
      follow(
        e,
        (x, y) => {
          const heads = all("thead th[data-column]");
          const at = heads.findIndex((head) => {
            const r = head.getBoundingClientRect();
            return x < r.left + r.width / 2;
          });
          const next = heads[at];
          const last = heads.at(-1);
          before = at === 0 ? undefined : (next?.dataset.column ?? null);
          const line = next?.getBoundingClientRect().left ?? last?.getBoundingClientRect().right ?? 0;
          setHold({ kind: "column", id: column.id, x, y, line: at === 0 ? null : line - corner().left });
        },
        () => before !== undefined && before !== column.id && onMoveColumn(column.id, before),
      );
    },
    /** The handle of a row. It stays among the rows of its own group. */
    row: (id: string) => (e: PointerEvent<HTMLElement>) => {
      if (e.button || !box.current) return;
      e.preventDefault();
      const group = e.currentTarget.closest("tr")?.dataset.group;
      const seen = () => all("tr[data-row]").filter((row) => row.dataset.group === group);
      let at: number | undefined;
      follow(
        e,
        (x, y) => {
          const rows = seen();
          const k = rows.findIndex((row) => {
            const r = row.getBoundingClientRect();
            return y < r.top + r.height / 2;
          });
          at = k < 0 ? rows.length : k;
          const line =
            rows[k]?.getBoundingClientRect().top ?? rows.at(-1)?.getBoundingClientRect().bottom ?? 0;
          setHold({ kind: "row", id, x, y, line: line - corner().top });
        },
        () => {
          const ids = seen().map((row) => row.dataset.row ?? "");
          const mine = ids.indexOf(id);
          if (at === undefined || at === mine || at === mine + 1) return;
          const to = rowPlace(
            ids.filter((other) => other !== id),
            at > mine ? at - 1 : at,
          );
          if (to) onMoveRow(id, to);
        },
      );
    },
  };
}
/** How wide a cell's words are when nothing cuts them off. */
function wordsWidth(cell: HTMLElement): number {
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) return 0;
  let need = 0;
  const walk = (el: Element) => {
    const field = el instanceof HTMLInputElement && el.type !== "checkbox" ? el : null;
    const own = [...el.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
    const text = field ? field.value : own.map((node) => node.textContent).join("");
    if (text.trim()) {
      const look = getComputedStyle(el);
      pen.font = `${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
      const from = el.getBoundingClientRect().left - cell.getBoundingClientRect().left;
      // The words of a field at the right begin at its edge, so both of its insets count.
      const inset = Number.parseFloat(look.paddingLeft) + Number.parseFloat(look.paddingRight);
      need = Math.max(need, from + pen.measureText(text).width + inset + (field ? 0 : 10));
    }
    for (const child of el.children) {
      // What only shows under the pointer takes no room.
      if (!child.hasAttribute("data-floats")) walk(child);
    }
  };
  walk(cell);
  return need;
}

/** ⌘Z takes back what was moved or widened last. Words that were typed after it come first, and their field takes those back itself. */
export function useTakeBack(root: RefObject<HTMLElement | null>, onUndo?: () => void) {
  const moves = useRef<number[]>([]);
  const undo = useRef(onUndo);
  undo.current = onUndo;
  useEffect(() => {
    let typed = 0;
    const mine = (target: EventTarget | null) => target instanceof Node && !!root.current?.contains(target);
    const input = (e: Event) => {
      if (mine(e.target)) typed = performance.now();
    };
    const key = (e: globalThis.KeyboardEvent) => {
      const last = moves.current.at(-1);
      if (!undo.current || last === undefined || last < typed) return;
      if (e.key.toLowerCase() !== "z" || e.shiftKey || e.altKey) return;
      if (!(isApplePlatform() ? e.metaKey : e.ctrlKey)) return;
      const elsewhere =
        e.target instanceof Element &&
        !mine(e.target) &&
        e.target.closest("input, textarea, [contenteditable=true], [role=dialog]");
      if (elsewhere) return;
      e.preventDefault();
      moves.current.pop();
      undo.current();
    };
    addEventListener("input", input, true);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("input", input, true);
      removeEventListener("keydown", key);
    };
  }, [root]);
  /** Call it with everything that ⌘Z may take back. */
  return () => moves.current.push(performance.now());
}

/** The line that shows where a column or a row lands, and the name of what is held. */
export function Held({ hold, name, column }: { hold: TableHold | null; name: string; column?: TableColumn }) {
  if (!hold || hold.kind === "width") return null;
  const Icon = column && columnIcons[column.type];
  const upright = hold.kind === "column";
  return (
    <>
      {hold.line !== null && (
        <span
          data-drop-line=""
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute z-20 rounded-full bg-ring",
            upright ? "inset-y-0 w-0.5 -translate-x-1/2" : "inset-x-0 h-0.5 -translate-y-1/2",
          )}
          style={upright ? { left: hold.line } : { top: hold.line }}
        />
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none fixed z-50 flex h-8 max-w-60 items-center gap-1.5 rounded-control border border-border bg-popover px-2.5 font-medium shadow-overlay"
        style={{ left: hold.x + 10, top: hold.y + 8 }}
      >
        {Icon && <Icon size={13} className="shrink-0 text-muted-foreground" />}
        <span className="truncate">{name}</span>
      </span>
    </>
  );
}

export interface RowHandleProps {
  /** The view is sorted, so a row has its place already. */
  sorted: boolean;
  held: boolean;
  onPointerDown: (e: PointerEvent<HTMLElement>) => void;
}
/** The handle at the left of a row. The keyboard moves a row with Option, Shift and an arrow key instead. */
export function RowHandle({ sorted, held, onPointerDown }: RowHandleProps) {
  const words = useWords().table;
  return (
    <Tooltip
      content={sorted ? words.sorted : words.drag}
      shortcut={sorted ? undefined : "Alt+Shift+↑"}
      side="top"
    >
      <button
        type="button"
        tabIndex={-1}
        data-handle=""
        data-floats=""
        aria-disabled={sorted || undefined}
        aria-label={sorted ? words.sorted : words.dragRow}
        onPointerDown={sorted ? undefined : onPointerDown}
        className={cn(
          "absolute inset-y-1 -left-6 grid w-6 touch-none place-items-center rounded-badge text-faint-foreground opacity-0 transition-opacity group-hover/tr:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
          sorted
            ? "cursor-not-allowed"
            : "cursor-grab hover:bg-hover hover:text-foreground active:cursor-grabbing",
          held && "opacity-100",
        )}
      >
        <GripVertical size={14} />
      </button>
    </Tooltip>
  );
}
/** Option, Shift and Up or Down move a row, and the cursor stays where it was. */
export const rowKeys =
  (row: string, seen: readonly string[], sorted: boolean, onMoveRow: TableArrangeActs["onMoveRow"]) =>
  (e: KeyboardEvent) => {
    const way = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (!way || !e.altKey || !e.shiftKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    e.stopPropagation();
    const at = seen.indexOf(row) + way;
    if (sorted || at < 0 || at >= seen.length) return;
    const on = document.activeElement;
    const to = rowPlace(
      seen.filter((id) => id !== row),
      at,
    );
    if (to) onMoveRow(row, to);
    requestAnimationFrame(() => on instanceof HTMLElement && on.isConnected && on.focus());
  };
