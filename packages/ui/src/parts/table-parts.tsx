import {
  Calendar,
  ChartColumnBig,
  CheckSquare,
  Columns3,
  Combine,
  GalleryHorizontalEnd,
  Hash,
  Link2,
  type LucideIcon,
  Sigma,
  Sparkles,
  SquareChartGantt,
  Table2,
  Tag,
  Type,
  UserRound,
  Waypoints,
} from "lucide-react";
import { useDays } from "#lib/days";
import { type PartWords, useWords } from "#lib/words";
import type { IssuePerson } from "./issue-parts";

export const columnTypes = [
  "text",
  "number",
  "select",
  "date",
  "checkbox",
  "person",
  "url",
  "formula",
  "relation",
  "rollup",
  "ai",
] as const;
export type ColumnType = (typeof columnTypes)[number];
/** These are set up in a form of their own, so no other type turns into one of them. */
export const madeTypes: readonly ColumnType[] = ["formula", "relation", "rollup"];

export interface TableOption {
  id: string;
  name: string;
  /** One of the paints: grey, green, teal, blue, violet, pink, red, marigold. */
  color: string;
}
/** A row of another table. */
export interface TableLink {
  id: string;
  name: string;
}
/** A day is 2026-12-28, a choice and a person are their id, and linked rows are a list. */
export type TableValue = string | number | boolean | null | readonly TableLink[];
export interface TableColumn {
  id: string;
  name: string;
  type: ColumnType;
  /** In px, 80 to 800. Default: 160. */
  width?: number;
  /** The choices of a Choice column. */
  options?: readonly TableOption[];
  /** The foot shows what the rows add up to. */
  sum?: boolean;
  money?: boolean;
  /** What a formula or linked rows come to. Default: "number". */
  holds?: "number" | "date" | "yes" | "words";
  /** A number from 0 to 1 that is shown as a bar. */
  share?: boolean;
  /** Somebody said what AI writes here. Without it there is nothing to fill in. */
  ready?: boolean;
  /** The table that its rows link to was deleted. */
  gone?: boolean;
}
/** A cell that follows a result in a scratchpad. */
export interface TableFollow {
  /** Where the result is: "Dinner, Rough: hall dinner". */
  from: string;
  /** How it stands: "Follows a result", or why it can't. */
  says: string;
  ok: boolean;
  onOpen?: () => void;
}
export interface TableRow {
  id: string;
  /** By column. The app works formulas and linked rows out, and never puts a value of the vault here. */
  cells: Readonly<Record<string, TableValue>>;
  /** Something is written on the row's own page. */
  page?: boolean;
  /** The columns that AI fills in and somebody typed over. */
  own?: readonly string[];
  /** The columns that are being filled in now. */
  busy?: readonly string[];
  follows?: Readonly<Record<string, TableFollow>>;
}

export const tableKinds = ["table", "board", "gallery", "calendar", "timeline", "chart"] as const;
export type TableKind = (typeof tableKinds)[number];
export type FilterHow = "is" | "not" | "has" | "over" | "under" | "before" | "after" | "empty" | "filled";
export interface TableFilter {
  id: string;
  column: string;
  how: FilterHow;
  /** A number and a day are kept as words. "today" is always the day it is. */
  value?: string;
}
export interface TableSort {
  column: string;
  down?: boolean;
}
export interface TableLook {
  id: string;
  name: string;
  kind: TableKind;
  filters: readonly TableFilter[];
  /** One filter is enough, and not every one. */
  any?: boolean;
  sort: readonly TableSort[];
  /** The column whose values are the headings, or the lanes of a board. */
  group?: string;
  /** The columns that this view leaves out. */
  hidden?: readonly string[];
  /** The columns that a bar of the timeline starts and ends on. */
  start?: string;
  end?: string;
}
/** How numbers are read and written, as the settings say. */
export interface TableNumbers {
  /** Reads what somebody typed. null when it isn't a number. */
  read: (typed: string) => number | null;
  /** "₹60,000" */
  write: (value: number, column: TableColumn) => string;
  /** The way it is typed: 60000. */
  plain: (value: number) => string;
}
/** What a table needs beside its columns and rows. */
export interface TableAround {
  people: readonly IssuePerson[];
  numbers: TableNumbers;
}

export const columnIcons: Record<ColumnType, LucideIcon> = {
  text: Type,
  number: Hash,
  select: Tag,
  date: Calendar,
  checkbox: CheckSquare,
  person: UserRound,
  url: Link2,
  formula: Sigma,
  relation: Waypoints,
  rollup: Combine,
  ai: Sparkles,
};
export const lookIcons: Record<TableKind, LucideIcon> = {
  table: Table2,
  board: Columns3,
  gallery: GalleryHorizontalEnd,
  calendar: Calendar,
  timeline: SquareChartGantt,
  chart: ChartColumnBig,
};
export const paints = ["grey", "green", "marigold", "blue", "pink", "violet", "teal", "red"] as const;

/** A choice, on its own colour. */
export const ChoiceChip = ({ name, color }: { name: string; color: string }) => (
  <span
    className="inline-block max-w-full truncate rounded-full px-2 py-0.5 text-meta"
    style={{ background: `var(--cv-${color})`, color: `var(--cv-${color}-ink)` }}
  >
    {name}
  </span>
);

/** What a column holds, whatever made it. */
export function holds(column: TableColumn): "number" | "date" | "yes" | "words" | "choice" {
  const { type } = column;
  if (type === "number") return "number";
  if (type === "date") return "date";
  if (type === "checkbox") return "yes";
  if (type === "select" || type === "person" || type === "relation") return "choice";
  if (type === "formula" || type === "rollup") return column.holds ?? "number";
  return "words";
}
const hows: Record<ReturnType<typeof holds>, readonly FilterHow[]> = {
  number: ["is", "over", "under", "empty", "filled"],
  date: ["is", "before", "after", "empty", "filled"],
  yes: ["is"],
  words: ["has", "is", "not", "empty", "filled"],
  choice: ["is", "not", "empty", "filled"],
};
export const howsFor = (column: TableColumn) => hows[holds(column)];

/** The column a row is called by: the first one with words in it. */
export const nameColumn = (columns: readonly TableColumn[]) =>
  columns.find((column) => column.type === "text") ?? columns[0];
export const isEmpty = (value: TableValue | undefined): value is null | undefined | "" | readonly [] =>
  value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length);
const isDay = (value: string) => /^\d{4}-\d\d-\d\d$/.test(value);

/** Says a cell in words. */
export function useCellWords({ people, numbers }: TableAround) {
  const words = useWords();
  const { date } = useDays();
  return (row: TableRow, column: TableColumn): string => {
    const value = row.cells[column.id];
    if (isEmpty(value)) return "";
    if (typeof value === "object") return value.map((link) => link.name).join(", ");
    if (typeof value === "boolean") return value ? words.table.yes : words.table.no;
    if (typeof value === "number") {
      return column.share ? `${Math.round(value * 100)}%` : numbers.write(value, column);
    }
    if (column.type === "select") return column.options?.find((o) => o.id === value)?.name ?? "";
    if (column.type === "person") return people.find((p) => p.id === value)?.name ?? "";
    return isDay(value) ? date(value) : value;
  };
}
export const rowName = (row: TableRow, columns: readonly TableColumn[], words: PartWords) =>
  String(row.cells[nameColumn(columns)?.id ?? ""] ?? "") || words.table.untitledRow;

export interface RowGroup {
  /** The value they share, empty for rows without one. */
  id: string;
  name: string;
  color: string;
  rows: readonly TableRow[];
}
/** Rows under one heading each, in the order of the choices. */
export function groupRows(
  rows: readonly TableRow[],
  column: TableColumn | undefined,
  say: (row: TableRow, column: TableColumn) => string,
  words: PartWords,
): RowGroup[] {
  if (!column) return [{ id: "", name: "", color: "grey", rows }];
  const key = (row: TableRow) => {
    if (column.type === "select") return String(row.cells[column.id] ?? "");
    if (column.type === "checkbox") return row.cells[column.id] ? words.table.ticked : words.table.notTicked;
    return say(row, column);
  };
  const by = new Map<string, TableRow[]>();
  for (const row of rows) by.set(key(row), [...(by.get(key(row)) ?? []), row]);
  const known =
    column.type === "select"
      ? (column.options ?? [])
      : [...by.keys()]
          .filter(Boolean)
          .sort()
          .map((name, i) => ({ id: name, name, color: paints[(i + 1) % paints.length] ?? "grey" }));
  return [...known, { id: "", name: words.table.without(column.name), color: "grey" }].flatMap((group) => {
    const inside = by.get(group.id);
    return inside ? [{ id: group.id, name: group.name, color: group.color, rows: inside }] : [];
  });
}
