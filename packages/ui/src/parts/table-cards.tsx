import { ChevronLeft, ChevronRight, FileText, Plus } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, type ReactNode, useId, useRef, useState } from "react";
import { dayDate, isoDay, useDays } from "#lib/days";
import { grab } from "#lib/grab";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { IconButton } from "./icon-button";
import { PersonFace } from "./issue-parts";
import { type RowPlace, rowPlace } from "./table-arrange";
import { ShareBar } from "./table-cell";
import {
  ChoiceChip,
  isEmpty,
  nameColumn,
  type RowGroup,
  rowName,
  type TableAround,
  type TableColumn,
  type TableRow,
  useCellWords,
} from "./table-parts";

interface RowsProps extends TableAround {
  /** Every column, and the ones that this view leaves out. */
  columns: readonly TableColumn[];
  hidden?: readonly string[];
  rows: readonly TableRow[];
  onOpen: (row: string) => void;
}

/** The first three things a row says beside its name and its choice. */
function CardFacts({
  row,
  shown,
  ...around
}: { row: TableRow; shown: readonly TableColumn[] } & TableAround) {
  const say = useCellWords(around);
  const facts = shown.filter((column) => !isEmpty(row.cells[column.id])).slice(0, 3);
  return (
    <div className="grid gap-1">
      {facts.map((column) => {
        const value = row.cells[column.id];
        const person = column.type === "person" && around.people.find((p) => p.id === value);
        return (
          <div
            key={column.id}
            className="flex items-center justify-between gap-2 text-meta text-muted-foreground"
          >
            <span>{column.name}</span>
            <span className="truncate text-foreground">
              {person ? (
                <PersonFace person={person} />
              ) : column.share && typeof value === "number" ? (
                <ShareBar value={value} />
              ) : (
                say(row, column)
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
interface CardNameProps {
  row: TableRow;
  name: string;
  onOpen: (row: string) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void;
  /** The id of the words that say how to move it. */
  hint?: string;
}
/** The name covers its whole card, so a press anywhere on the card opens the row. */
const CardName = ({ row, name, onOpen, onKeyDown, hint }: CardNameProps) => {
  const words = useWords().table;
  return (
    <button
      type="button"
      data-card-name={row.id}
      aria-describedby={hint}
      onClick={() => onOpen(row.id)}
      onKeyDown={onKeyDown}
      className="mb-1.5 flex w-full items-center gap-1.5 text-left font-medium after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring"
    >
      <span className="min-w-0 flex-1 truncate">{name}</span>
      {row.page && (
        <FileText
          size={13}
          role="img"
          aria-label={words.hasPage}
          className="shrink-0 text-muted-foreground"
        />
      )}
    </button>
  );
};
/** What stands on a card: not its name, its choice or a tick. */
const factsOf = (columns: readonly TableColumn[], hidden: readonly string[], group?: TableColumn) =>
  columns.filter(
    (column) =>
      column !== nameColumn(columns) &&
      column !== group &&
      column.type !== "checkbox" &&
      !hidden.includes(column.id),
  );

interface Lift {
  id: string;
  lane: string;
  /** The place among the other cards of the lane. Only its own lane has places. */
  at: number | null;
  /** Where the line is, from the top of the lane. */
  line: number | null;
  /** How far the pointer took the card. Without it the card is moved with the keyboard. */
  by?: { x: number; y: number };
}
const none = "none";

export interface TableBoardProps extends RowsProps {
  group: TableColumn;
  /** A sorted view gives every card its place, so cards only change lanes. */
  sorted: boolean;
  /** Left out, the board is only to look at. */
  acts?: {
    onLane: (row: string, option: string | null) => void;
    onMoveRow: (row: string, to: RowPlace) => void;
    onAdd: (option: string | null) => void;
  };
}
/** A lane for each choice, with cards to drag. With the keyboard, Space picks a card up and puts it down. */
export function TableBoard({
  columns,
  hidden = [],
  rows,
  group,
  sorted,
  acts,
  onOpen,
  ...around
}: TableBoardProps) {
  const words = useWords();
  const says = words.table;
  const board = useRef<HTMLDivElement>(null);
  const hint = useId();
  const [lift, setLift] = useState<Lift | null>(null);
  const [said, setSaid] = useState("");
  const shown = factsOf(columns, hidden, group);
  const lanes = [
    ...(group.options ?? []),
    { id: none, name: says.without(group.name), color: "grey" },
  ].flatMap((option) => {
    const inside = rows.filter((row) => (row.cells[group.id] ?? none) === option.id);
    return option.id === none && !inside.length ? [] : [{ option, inside }];
  });
  const laneOf = (id: string) => lanes.find((lane) => lane.inside.some((row) => row.id === id));
  const laneBox = (id: string) => board.current?.querySelector<HTMLElement>(`[data-lane="${id}"]`);
  const cardsOf = (lane: string, but: string) =>
    [...(laneBox(lane)?.querySelectorAll<HTMLElement>("[data-card]") ?? [])].filter(
      (card) => card.dataset.card !== but,
    );
  /** The line before the other card at this place, or behind the last one. */
  const lineAt = (lane: string, but: string, at: number) => {
    const others = cardsOf(lane, but);
    const next = others[at]?.getBoundingClientRect().top;
    const y = next ?? (others.at(-1)?.getBoundingClientRect().bottom ?? 0) + 8;
    return y - 4 - (laneBox(lane)?.getBoundingClientRect().top ?? 0);
  };
  const place = (id: string, lane: string, at: number | null, by?: Lift["by"]): Lift => {
    const own = laneOf(id)?.option.id === lane && !sorted && cardsOf(lane, id).length > 0;
    return { id, lane, at: own ? at : null, line: own && at !== null ? lineAt(lane, id, at) : null, by };
  };
  const drop = (from: Lift) => {
    const own = laneOf(from.id);
    if (!own || !acts) return;
    if (own.option.id !== from.lane) return acts.onLane(from.id, from.lane === none ? null : from.lane);
    if (from.at === null) return;
    const ids = own.inside.map((row) => row.id);
    if (from.at === ids.indexOf(from.id)) return;
    const to = rowPlace(
      ids.filter((id) => id !== from.id),
      from.at,
    );
    if (to) acts.onMoveRow(from.id, to);
  };
  const press = (id: string) => (e: PointerEvent<HTMLElement>) => {
    if (e.target instanceof Element && e.target.closest("input")) return;
    const start = { x: e.clientX, y: e.clientY };
    let now: Lift | null = null;
    grab(e, {
      onStart: () => {},
      onMove: (x, y) => {
        const over = lanes.find(({ option }) => {
          const r = laneBox(option.id)?.getBoundingClientRect();
          return r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        })?.option.id;
        const at = over
          ? cardsOf(over, id).filter((card) => {
              const r = card.getBoundingClientRect();
              return y > r.top + r.height / 2;
            }).length
          : null;
        now = place(id, over ?? "", at, { x: x - start.x, y: y - start.y });
        setLift(now);
      },
      onEnd: (dropped) => {
        setLift(null);
        if (dropped && now?.lane) drop(now);
      },
    });
  };
  const keys = (row: TableRow, name: string) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const own = laneOf(row.id);
    if (!own) return;
    const held = lift?.id === row.id && !lift.by ? lift : null;
    const back = () => {
      const id = row.id;
      requestAnimationFrame(() =>
        board.current?.querySelector<HTMLElement>(`[data-card-name="${id}"]`)?.focus(),
      );
    };
    if (e.key === " ") {
      e.preventDefault();
      if (held) {
        drop(held);
        setLift(null);
        setSaid(says.putDown(name));
        back();
      } else {
        setLift(place(row.id, own.option.id, own.inside.indexOf(row)));
        setSaid(says.pickedUp(name));
      }
      return;
    }
    if (!held) return;
    const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const way = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setLift(null);
      setSaid(says.putBack(name));
    } else if (e.key === "Enter") e.preventDefault();
    else if (side) {
      e.preventDefault();
      const next = lanes[lanes.findIndex((lane) => lane.option.id === held.lane) + side];
      if (!next) return;
      const home = next === own ? own.inside.indexOf(row) : null;
      setLift(place(row.id, next.option.id, home));
      setSaid(says.overLane(next.option.name));
    } else if (way) {
      e.preventDefault();
      const at = (held.at ?? 0) + way;
      if (held.at === null || at < 0 || at >= own.inside.length) return;
      setLift(place(row.id, held.lane, at));
      setSaid(says.atPlace(at + 1, own.inside.length));
    }
  };

  return (
    <div ref={board} className="flex items-start gap-3">
      <p id={hint} hidden>
        {says.boardKeys}
      </p>
      <p role="status" className="sr-only">
        {said}
      </p>
      {lanes.map(({ option, inside }) => {
        const over = lift?.lane === option.id;
        return (
          <section
            key={option.id}
            aria-label={option.name}
            data-lane={option.id}
            className={cn(
              "relative flex w-64 shrink-0 flex-col gap-2 rounded-card p-2 transition-colors",
              over ? "bg-accent-subtle" : "bg-background-sunken",
            )}
          >
            {over && lift.line !== null && (
              <span
                data-drop-line=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 z-1 h-0.5 -translate-y-1/2 rounded-full bg-ring"
                style={{ top: lift.line }}
              />
            )}
            <div className="flex h-7 items-center gap-2 px-1">
              <ChoiceChip {...option} />
              <span className="text-meta text-muted-foreground">{inside.length}</span>
            </div>
            {inside.map((row) => {
              const name = rowName(row, columns, words);
              const held = lift?.id === row.id ? lift : null;
              return (
                <div
                  key={row.id}
                  data-card={row.id}
                  onPointerDown={acts && press(row.id)}
                  style={held?.by && { transform: `translate(${held.by.x}px, ${held.by.y}px)` }}
                  className={cn(
                    "relative rounded-card border border-border bg-surface p-3 hover:border-input-hover",
                    acts && "cursor-grab",
                    held && "z-10 shadow-overlay",
                  )}
                >
                  <CardName
                    row={row}
                    name={name}
                    onOpen={onOpen}
                    onKeyDown={acts && keys(row, name)}
                    hint={acts && hint}
                  />
                  <CardFacts row={row} shown={shown} {...around} />
                </div>
              );
            })}
            {acts && (
              <button
                type="button"
                aria-label={says.newIn(option.name)}
                onClick={() => acts.onAdd(option.id === none ? null : option.id)}
                className="flex h-8 items-center gap-1.5 rounded-control px-2 text-meta text-muted-foreground hover:bg-hover"
              >
                <Plus size={13} />
                {says.new}
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** Cards with a coloured head, at least 220 wide. */
export function TableGallery({
  columns,
  hidden = [],
  rows,
  group,
  onOpen,
  ...around
}: RowsProps & { group?: TableColumn }) {
  const words = useWords();
  const shown = factsOf(columns, hidden, group);
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
      {rows.map((row) => {
        const option = group?.options?.find((o) => o.id === row.cells[group.id]);
        const color = option?.color ?? "grey";
        const name = rowName(row, columns, words);
        const letter = [...String(row.cells[nameColumn(columns)?.id ?? ""] || "?")][0];
        return (
          <div
            key={row.id}
            className="relative overflow-hidden rounded-card border border-border bg-surface transition-colors ring-in hover:border-input-hover"
          >
            <div
              aria-hidden="true"
              className="grid h-24 place-items-center text-display font-bold"
              style={{
                background: `var(--cv-${color})`,
                color: `color-mix(in oklab, var(--cv-${color}-line) 55%, var(--foreground))`,
              }}
            >
              {letter}
            </div>
            <div className="p-3">
              <CardName row={row} name={name} onOpen={onOpen} />
              {option && (
                <div className="mb-1.5">
                  <ChoiceChip {...option} />
                </div>
              )}
              <CardFacts row={row} shown={shown} {...around} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface TableCalendarProps {
  columns: readonly TableColumn[];
  rows: readonly TableRow[];
  dates: TableColumn;
  onOpen: (row: string) => void;
  onAdd?: (day: string) => void;
}
/** Six weeks of one month, Monday first. */
export function TableCalendar({ columns, rows, dates, onOpen, onAdd }: TableCalendarProps) {
  const words = useWords();
  const { date, weekday, month } = useDays();
  const [ahead, setAhead] = useState(0);
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + ahead, 1);
  const start = -((first.getDay() + 6) % 7);
  const days = Array.from({ length: 42 }, (_, i) => isoDay(start + i, first));
  const head = isoDay(0, first);
  return (
    <div>
      <div className="mb-3 flex items-center gap-1">
        <h2 aria-live="polite" className="w-44 text-heading font-semibold">
          {month(head)} {first.getFullYear()}
        </h2>
        <IconButton label={words.table.monthBefore} onClick={() => setAhead(ahead - 1)}>
          <ChevronLeft size={16} />
        </IconButton>
        <IconButton label={words.table.monthAfter} onClick={() => setAhead(ahead + 1)}>
          <ChevronRight size={16} />
        </IconButton>
      </div>
      <div className="grid grid-cols-7 overflow-hidden rounded-card border border-border ring-in">
        {days.slice(0, 7).map((day) => (
          <div
            key={day}
            className="border-b border-border bg-background-sunken px-2 py-1.5 text-meta text-muted-foreground"
          >
            {weekday(day)}
          </div>
        ))}
        {days.map((day, i) => {
          const inside = dayDate(day).getMonth() === first.getMonth();
          return (
            <div
              key={day}
              className={cn(
                "group/day min-h-24 border-border p-1.5",
                (i + 1) % 7 && "border-r",
                i < 35 && "border-b",
                !inside && "bg-background-sunken text-muted-foreground",
              )}
            >
              <div className="mb-1 flex items-center">
                <span
                  aria-current={day === isoDay() ? "date" : undefined}
                  className={cn(
                    "grid size-6 place-items-center rounded-full text-meta tabular-nums",
                    day === isoDay() && "bg-primary text-primary-foreground",
                  )}
                >
                  {dayDate(day).getDate()}
                </span>
                {onAdd && (
                  <button
                    type="button"
                    aria-label={words.table.addOn(date(day, { month: "long" }))}
                    onClick={() => onAdd(day)}
                    className="ml-auto grid size-5 place-items-center rounded-badge text-muted-foreground opacity-0 group-hover/day:opacity-100 hover:bg-hover focus-visible:opacity-100 pointer-coarse:opacity-100"
                  >
                    <Plus size={12} />
                  </button>
                )}
              </div>
              {rows
                .filter((row) => row.cells[dates.id] === day)
                .map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => onOpen(row.id)}
                    className="mb-0.5 block w-full truncate rounded-badge bg-accent-subtle px-1.5 py-0.5 text-left text-meta text-accent-text hover:underline"
                  >
                    {rowName(row, columns, words)}
                  </button>
                ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface TableListProps extends RowsProps {
  groups: readonly RowGroup[];
  /** The column that the headings come from. */
  group?: string;
  onAdd?: () => void;
  /** What stands under the rows. */
  foot?: (big?: TableColumn) => ReactNode;
}
/** On a phone a table reads as a list: the name, then what matters most, one row under another. */
export function TableList({
  columns,
  hidden = [],
  groups,
  group,
  onOpen,
  onAdd,
  foot,
  ...around
}: TableListProps) {
  const words = useWords();
  const say = useCellWords(around);
  const name = nameColumn(columns);
  const pick = columns.find((column) => column.type === "select" && column.id !== group);
  const rest = columns.filter(
    (column) => column !== name && column !== pick && column.id !== group && !hidden.includes(column.id),
  );
  const big =
    rest.find((column) => column.sum) ?? rest.find((column) => ["number", "date"].includes(column.type));
  /** A tick is said with the name of its column. */
  const short = (row: TableRow, column: TableColumn) => {
    if (column.type === "person") return "";
    if (column.type === "checkbox") return row.cells[column.id] ? column.name : "";
    return say(row, column);
  };
  return (
    <div className="-mx-4">
      {groups.map((set) => (
        <section key={set.id || "-"} aria-label={set.name || undefined}>
          {set.name && (
            <h2 className="flex h-10 items-center gap-2 px-4">
              <ChoiceChip name={set.name} color={set.color} />
              <span className="text-meta text-muted-foreground">{set.rows.length}</span>
            </h2>
          )}
          <ul className={cn(set.name && "border-t border-border")}>
            {set.rows.map((row) => {
              const option = pick?.options?.find((o) => o.id === row.cells[pick.id]);
              const small = rest
                .filter((column) => column !== big)
                .map((column) => short(row, column))
                .filter(Boolean)
                .slice(0, 2)
                .join(" · ");
              return (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(row.id)}
                    className="flex min-h-15 w-full items-center gap-3 border-b border-border px-4 py-2.5 text-left active:bg-hover focus-visible:outline-offset-[-2px]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-medium">{rowName(row, columns, words)}</span>
                        {option && <ChoiceChip {...option} />}
                      </span>
                      {small && (
                        <span className="mt-0.5 block truncate text-meta text-muted-foreground">{small}</span>
                      )}
                    </span>
                    {big && (
                      <span className="shrink-0 text-right">
                        <span className="block tabular-nums">{say(row, big)}</span>
                        <span className="block text-tiny text-muted-foreground">{big.name}</span>
                      </span>
                    )}
                    <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className="flex min-h-touch-min w-full items-center gap-2 px-4 text-muted-foreground"
        >
          <Plus size={16} />
          {words.table.newRow}
        </button>
      )}
      <p className="px-4 pt-3 text-meta text-muted-foreground tabular-nums">{foot?.(big)}</p>
    </div>
  );
}
