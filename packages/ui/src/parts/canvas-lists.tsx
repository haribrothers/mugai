import { Plus, SquareCheckBig, X } from "lucide-react";
import { type KeyboardEvent, useId, useState } from "react";
import type { CanvasLook } from "#lib/canvas";
import { type CanvasThingProps, useSketch } from "#lib/canvas-context";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";

export interface KanbanCard {
  id: string;
  text: string;
  /** The issue that was made from it. */
  itemId?: string;
}
export interface KanbanColumn {
  id: string;
  name: string;
  cards: KanbanCard[];
}
export interface KanbanThing {
  type: "kanban";
  title: string;
  columns: KanbanColumn[];
  size?: number;
  look?: CanvasLook;
}
export interface GridThing {
  type: "grid";
  /** Row by row. The first row holds the names of the columns. */
  cells: string[][];
  size?: number;
  look?: CanvasLook;
}
type On<T> = T & Omit<CanvasThingProps<T>, "onChange"> & { onChange?: (change: Partial<T>) => void };

const small =
  "reach grid size-5 shrink-0 place-items-center rounded-mark text-muted-foreground transition-colors duration-fast hover:bg-hover hover:text-foreground";
/** A field that looks like the words in it. */
const bare = "min-w-0 rounded-mark bg-transparent";
const fresh = () => crypto.randomUUID().slice(0, 8);

/** Moves a card into a column, before another card or to the end. */
export function moveCard(columns: KanbanColumn[], card: string, to: string, before?: string): KanbanColumn[] {
  const moved = columns.flatMap((c) => c.cards).find((c) => c.id === card);
  if (!moved || card === before) return columns;
  return columns.map((column) => {
    const cards = column.cards.filter((c) => c.id !== card);
    if (column.id === to) {
      const at = cards.findIndex((c) => c.id === before);
      cards.splice(at < 0 ? cards.length : at, 0, moved);
    }
    return { ...column, cards };
  });
}

/** Columns with cards. A card moves by dragging it, or with Alt and an arrow key. */
export function CanvasKanban({
  title,
  columns,
  size = 13,
  look,
  picked,
  onChange,
  onIssue,
}: On<KanbanThing> & { onIssue?: (card: string) => void }) {
  const words = useWords().canvas;
  const board = useId();
  const sketch = useSketch(look);
  const [over, setOver] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const set = (next: KanbanColumn[]) => onChange?.({ columns: next });
  const change = (id: string, more: (column: KanbanColumn) => Partial<KanbanColumn>) =>
    set(columns.map((c) => (c.id === id ? { ...c, ...more(c) } : c)));
  const add = (id: string, text: string) => {
    if (text.trim()) change(id, (c) => ({ cards: [...c.cards, { id: fresh(), text: text.trim() }] }));
  };
  const field = (card: string) => `${board}-${card}`;
  /** Alt with an arrow key does what dragging does. The focus goes along with the card. */
  const step = (e: KeyboardEvent, column: number, at: number) => {
    const card = columns[column]?.cards[at];
    if (!e.altKey || !card) return;
    const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const up = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!side && !up) return;
    e.preventDefault();
    e.stopPropagation();
    const to = columns[column + (side ?? 0)];
    if (!to || (up && !to.cards[at + up])) return;
    set(
      moveCard(columns, card.id, to.id, side ? to.cards[at]?.id : to.cards[up === 1 ? at + 2 : at - 1]?.id),
    );
    requestAnimationFrame(() => document.getElementById(field(card.id))?.focus());
  };
  return (
    <div
      className={cn(
        "cv-lifted w-max rounded-overlay border border-border bg-surface p-2",
        sketch && "font-hand",
        picked && "cv-on",
      )}
      style={{ fontSize: size }}
    >
      {onChange ? (
        <input
          value={title}
          aria-label={words.boardName}
          onChange={(e) => onChange({ title: e.target.value })}
          className={cn(bare, "mb-1.5 w-full px-1.5 py-1 text-[1.077em] font-semibold")}
        />
      ) : (
        <div className="mb-1.5 px-1.5 py-1 text-[1.077em] font-semibold">{title}</div>
      )}
      <div className="flex items-start gap-2">
        {columns.map((column, x) => (
          // biome-ignore lint/a11y/noStaticElementInteractions: only takes what is dropped; Alt and the arrow keys do the same
          <div
            key={column.id}
            onDragOver={(e) => {
              if (!onChange) return;
              e.preventDefault();
              setOver(column.id);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              const before = (e.target as Element).closest<HTMLElement>("[data-card]")?.dataset.card;
              set(moveCard(columns, e.dataTransfer.getData("text/card"), column.id, before));
            }}
            style={{ width: Math.round(196 * Math.max(1, size / 13)) }}
            className={cn(
              "shrink-0 rounded-control p-1.5 transition-colors duration-fast",
              over === column.id ? "bg-accent-subtle" : "bg-background-sunken",
            )}
          >
            <div className="flex items-center">
              {onChange ? (
                <input
                  value={column.name}
                  aria-label={words.columnName}
                  onChange={(e) => change(column.id, () => ({ name: e.target.value }))}
                  className={cn(bare, "min-h-6 flex-1 px-1.5 font-medium")}
                />
              ) : (
                <span className="min-h-6 flex-1 px-1.5 leading-6 font-medium">{column.name}</span>
              )}
              <span className="px-1 text-[0.885em] text-muted-foreground tabular-nums">
                {column.cards.length}
              </span>
              {onChange && columns.length > 1 && !column.cards.length && (
                <button
                  type="button"
                  aria-label={words.removeThis(column.name)}
                  onClick={() => set(columns.filter((c) => c.id !== column.id))}
                  className={small}
                >
                  <X size={12} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="mt-1 grid grid-cols-[minmax(0,1fr)] gap-1.5">
              {column.cards.map((card, y) => (
                // biome-ignore lint/a11y/noStaticElementInteractions: only starts a drag; Alt and the arrow keys do the same
                <div
                  key={card.id}
                  data-card={card.id}
                  draggable={!!onChange}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/card", card.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  className={cn(
                    "group/row flex items-start gap-1 rounded-control border border-border bg-surface p-2",
                    onChange && "cursor-grab",
                  )}
                >
                  {onChange ? (
                    <>
                      <textarea
                        id={field(card.id)}
                        value={card.text}
                        rows={Math.max(1, Math.ceil(card.text.length / 22))}
                        aria-label={words.card}
                        aria-description={words.moveCard}
                        aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown"
                        onKeyDown={(e) => step(e, x, y)}
                        onChange={(e) =>
                          change(column.id, (c) => ({
                            cards: c.cards.map((k) =>
                              k.id === card.id ? { ...k, text: e.target.value } : k,
                            ),
                          }))
                        }
                        className={cn(bare, "[field-sizing:content] flex-1 resize-none leading-snug")}
                      />
                      <span className="flex opacity-0 transition-opacity duration-fast group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:opacity-100">
                        {onIssue && !card.itemId && (
                          <button
                            type="button"
                            title={words.makeIssue}
                            aria-label={words.issueFrom(card.text)}
                            onClick={() => onIssue(card.id)}
                            className={small}
                          >
                            <SquareCheckBig size={12} aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={words.removeThis(card.text)}
                          onClick={() =>
                            change(column.id, (c) => ({ cards: c.cards.filter((k) => k.id !== card.id) }))
                          }
                          className={small}
                        >
                          <X size={12} aria-hidden="true" />
                        </button>
                      </span>
                    </>
                  ) : (
                    <span className="min-w-0 flex-1 leading-snug break-words">{card.text}</span>
                  )}
                </div>
              ))}
              {onChange &&
                (adding === column.id ? (
                  <input
                    // biome-ignore lint/a11y/noAutofocus: it takes the place of the button that was just pressed
                    autoFocus
                    placeholder={words.enterAdds}
                    aria-label={words.newCard}
                    onBlur={(e) => {
                      add(column.id, e.target.value);
                      setAdding(null);
                    }}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === "Escape") {
                        e.currentTarget.value = "";
                        setAdding(null);
                      }
                      if (e.key === "Enter") {
                        add(column.id, e.currentTarget.value);
                        e.currentTarget.value = "";
                      }
                    }}
                    className="min-h-8 w-full rounded-control border border-input bg-surface px-2"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setAdding(column.id)}
                    className="flex min-h-7 items-center gap-1.5 rounded-control px-1.5 text-muted-foreground transition-colors duration-fast hover:bg-hover pointer-coarse:min-h-11"
                  >
                    <Plus size={13} aria-hidden="true" />
                    {words.card}
                  </button>
                ))}
            </div>
          </div>
        ))}
        {onChange && (
          <button
            type="button"
            aria-label={words.addColumn}
            title={words.addColumn}
            onClick={() => set([...columns, { id: fresh(), name: words.newColumn, cards: [] }])}
            className="reach grid size-8 shrink-0 place-items-center rounded-control text-muted-foreground transition-colors duration-fast hover:bg-hover hover:text-foreground"
          >
            <Plus size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

const float =
  "reach grid place-items-center rounded-badge border border-border bg-popover text-muted-foreground transition-colors duration-fast hover:text-foreground";
/** A small table to write in. Rows and columns are added and taken away while it is picked. */
export function CanvasGrid({ cells, size = 13.5, look, picked, onChange }: On<GridThing>) {
  const words = useWords().canvas;
  const sketch = useSketch(look);
  const columns = cells[0]?.length ?? 1;
  const set = (next: string[][]) => onChange?.({ cells: next });
  return (
    <div
      className={cn(
        "cv-lifted relative w-max rounded-control bg-surface",
        sketch && "font-hand",
        picked && "cv-on",
      )}
    >
      <table
        className="border-separate border-spacing-0 overflow-hidden rounded-control border border-border"
        style={{ fontSize: size }}
      >
        <tbody>
          {cells.map((row, y) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a row is known by its place
            <tr key={y}>
              {row.map((value, x) => (
                <td
                  // biome-ignore lint/suspicious/noArrayIndexKey: so is a cell
                  key={x}
                  className={cn(
                    "border-border p-0",
                    y < cells.length - 1 && "border-b",
                    x < columns - 1 && "border-r",
                    y === 0 && "bg-background-sunken font-semibold",
                    x === 0 && "font-medium",
                  )}
                >
                  {onChange ? (
                    <textarea
                      value={value}
                      aria-label={words.cell(y + 1, x + 1)}
                      rows={value.split("\n").length}
                      onChange={(e) =>
                        set(
                          cells.map((r, i) =>
                            i === y ? r.map((v, k) => (k === x ? e.target.value : v)) : r,
                          ),
                        )
                      }
                      style={{ width: Math.round(132 * Math.max(1, size / 13.5)) }}
                      className="block [field-sizing:content] resize-none bg-transparent px-2.5 py-2 leading-snug -outline-offset-2"
                    />
                  ) : (
                    <div
                      style={{ width: Math.round(132 * Math.max(1, size / 13.5)) }}
                      className="px-2.5 py-2 leading-snug break-words whitespace-pre-wrap"
                    >
                      {value}
                    </div>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {picked && onChange && (
        <>
          <button
            type="button"
            aria-label={words.addRow}
            title={words.addRow}
            onClick={() => set([...cells, Array<string>(columns).fill("")])}
            className={cn(float, "absolute top-full left-1/2 mt-1.5 h-5 w-9 -translate-x-1/2")}
          >
            <Plus size={12} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={words.addColumn}
            title={words.addColumn}
            onClick={() => set(cells.map((row) => [...row, ""]))}
            className={cn(float, "absolute top-1/2 left-full ml-1.5 h-9 w-5 -translate-y-1/2")}
          >
            <Plus size={12} aria-hidden="true" />
          </button>
          <span className="absolute -top-8 left-0 flex gap-1 text-tiny whitespace-nowrap">
            {cells.length > 1 && (
              <button type="button" onClick={() => set(cells.slice(0, -1))} className={cn(float, "h-6 px-2")}>
                {words.removeRow}
              </button>
            )}
            {columns > 1 && (
              <button
                type="button"
                onClick={() => set(cells.map((row) => row.slice(0, -1)))}
                className={cn(float, "h-6 px-2")}
              >
                {words.removeColumn}
              </button>
            )}
          </span>
        </>
      )}
    </div>
  );
}
