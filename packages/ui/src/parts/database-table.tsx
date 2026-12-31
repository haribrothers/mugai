import {
  ArrowDown,
  ArrowLeftToLine,
  ArrowRightToLine,
  ArrowUp,
  Calculator,
  ChevronDown,
  FileText,
  FoldHorizontal,
  PanelTopOpen,
  Plus,
  RotateCcw,
  Search,
  Sigma,
  Sparkles,
  Trash2,
  UnfoldHorizontal,
} from "lucide-react";
import {
  type ComponentProps,
  Fragment,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useRef,
  useState,
} from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
} from "#ui/dropdown-menu";
import { SegmentedControl } from "#ui/segmented-control";
import { IconPicker } from "./icon-picker";
import { ItemMark } from "./item-mark";
import { NameField } from "./name-field";
import { EmptyState } from "./page";
import {
  Held,
  narrowest,
  RowHandle,
  rowKeys,
  type TableArrangeActs,
  useArrange,
  useTakeBack,
  widest,
  widthOf,
} from "./table-arrange";
import { TableBoard, TableCalendar, TableGallery, TableList } from "./table-cards";
import { CellEditor, ReadCell, type TableCellActs } from "./table-cell";
import { LookBar, type LookChange, LookTabs, type TableLookActs } from "./table-looks";
import {
  ChoiceChip,
  type ColumnType,
  columnIcons,
  columnTypes,
  groupRows,
  holds,
  madeTypes,
  rowName,
  type TableAround,
  type TableColumn,
  type TableLook,
  type TableRow,
  useCellWords,
} from "./table-parts";
import { Timeline, type TimelineZoom } from "./timeline";

/** Everything that changes the table. Left out, the table is only to look at. */
export interface TableActs extends TableCellActs, TableArrangeActs, TableLookActs {
  onTitle: (title: string) => void;
  onIcon: (icon?: string) => void;
  /** Adds a row, with these cells filled in, and gives its id back. */
  onAddRow: (cells?: Readonly<Record<string, string | null>>) => string | undefined;
  onDeleteRow: (row: string) => void;
  /** Adds a column and gives its id back, so that its name can be typed at once. The app opens the form of a type that needs one. */
  onAddColumn: (type: ColumnType) => string | undefined;
  onColumn: (id: string, change: Partial<Pick<TableColumn, "name" | "type" | "sum" | "money">>) => void;
  /** Opens the form with the formula, with what linked rows come to, or with what AI writes. */
  onSetUp: (column: string) => void;
  onDeleteColumn: (id: string) => void;
  /** ⌘Z right after a column or a row was moved, or a column widened. */
  onTakeBack?: () => void;
}
export interface DatabaseTableProps extends TableAround {
  title: string;
  icon?: string;
  columns: readonly TableColumn[];
  /** The rows of the open view: filtered, found and in its order. */
  rows: readonly TableRow[];
  /** The table has no rows at all, so there is nothing that a filter hides. */
  bare?: boolean;
  looks: readonly TableLook[];
  /** The id of the open view. */
  look: string;
  onLook: (id: string) => void;
  /** Filters and sorting also change for somebody who can only look. The app doesn't keep them then. */
  onLookChange: (id: string, change: LookChange) => void;
  find: string;
  onFind: (words: string) => void;
  /** The filters are put aside until the view is opened again. */
  aside?: boolean;
  /** Puts the filters aside and empties the find field. */
  onShowAll: () => void;
  onOpen: (row: string) => void;
  /** A line that says why nothing can be changed. */
  note?: ReactNode;
  /** The TableChart of a chart view. The app works its numbers out. */
  chart?: ReactNode;
  /** On a phone the rows are a list, and nothing is dragged. */
  narrow?: boolean;
  acts?: TableActs;
}

/** Rows that share the same columns, shown as a table, a board, a gallery, a calendar, a timeline or a chart. */
export function DatabaseTable(props: DatabaseTableProps) {
  const { title, icon, columns, rows, looks, people, numbers, narrow, note, onOpen } = props;
  const words = useWords();
  const says = words.table;
  const around = { people, numbers };
  const say = useCellWords(around);
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<TimelineZoom>("weeks");
  const look = looks.find((one) => one.id === props.look) ?? looks[0];

  const moved = useTakeBack(frame, props.acts?.onTakeBack);
  // Every move is remembered, so that ⌘Z knows whether a move or some typing came last.
  const acts = props.acts && {
    ...props.acts,
    onWiden: (column: string, width: number) => {
      moved();
      props.acts?.onWiden(column, width);
    },
    onMoveColumn: (column: string, before: string | null) => {
      moved();
      props.acts?.onMoveColumn(column, before);
    },
    onMoveRow: (row: string, to: Parameters<TableArrangeActs["onMoveRow"]>[1]) => {
      moved();
      props.acts?.onMoveRow(row, to);
    },
  };
  if (!look) return null;

  const change = (next: LookChange) => props.onLookChange(look.id, next);
  const { kind } = look;
  const choice =
    columns.find((column) => column.type === "select" && column.id === look.group) ??
    columns.find((column) => column.type === "select");
  const dates = columns.find((column) => column.type === "date");
  const start = columns.find((column) => column.id === look.start);
  const groupBy = columns.find((column) => column.id === look.group);
  const groups = groupRows(rows, kind === "table" || kind === "timeline" ? groupBy : undefined, say, words);
  const lacks =
    (kind === "board" && !choice) || (kind === "calendar" && !dates) || (kind === "timeline" && !start);
  const empty = !rows.length && !lacks && kind !== "timeline" && kind !== "chart";

  const add = (cells?: Readonly<Record<string, string | null>>) => {
    const id = acts?.onAddRow(cells);
    if (narrow && id) onOpen(id);
  };
  const addColumn = (type: ColumnType) => {
    const id = acts?.onAddColumn(type);
    if (id && kind === "timeline") change({ start: id, end: id });
  };
  const needs = (text: string, type: ColumnType) => (
    <p className="py-8 text-muted-foreground">
      {text}{" "}
      {acts && (
        <button
          type="button"
          className="font-medium text-accent-text underline"
          onClick={() => addColumn(type)}
        >
          {says.addOne}
        </button>
      )}
    </p>
  );
  const shared = { columns, hidden: look.hidden, rows, onOpen, ...around };
  const nothing = props.bare ? (
    <EmptyState
      title={says.noRows}
      action={
        acts && (
          <Button size="sm" variant="secondary" startIcon={<Plus size={14} />} onClick={() => add()}>
            {says.newRow}
          </Button>
        )
      }
    />
  ) : (
    <EmptyState
      title={says.noMatch}
      action={
        <Button size="sm" variant="secondary" onClick={props.onShowAll}>
          {says.showAll}
        </Button>
      }
    />
  );

  const mark = <ItemMark item={{ type: "table", icon }} size={24} />;
  return (
    <div ref={frame} className="flex h-full flex-col text-ui">
      <div className="shrink-0 px-8 pt-4 max-md:px-4">
        <div className={cn("flex items-center gap-1.5", acts ? "mb-3" : "mb-1")}>
          {acts ? (
            <>
              <IconPicker
                value={icon}
                onPick={acts.onIcon}
                onRemove={icon ? () => acts.onIcon(undefined) : undefined}
              >
                <button
                  type="button"
                  aria-label={says.changeIcon}
                  title={says.changeIcon}
                  className="-ml-1.5 grid size-9 shrink-0 place-items-center rounded-control transition-colors hover:bg-hover data-popup-open:bg-hover"
                >
                  {mark}
                </button>
              </IconPicker>
              <input
                value={title}
                onChange={(e) => acts.onTitle(e.target.value)}
                aria-label={says.title}
                placeholder={says.untitled}
                className="min-w-0 flex-1 bg-transparent text-title outline-none placeholder:text-placeholder focus-visible:outline-none"
              />
            </>
          ) : (
            <>
              {mark}
              <h1 className="min-w-0 flex-1 truncate text-title">{title || says.untitled}</h1>
            </>
          )}
        </div>
        {note && (
          <p role="status" className="mb-3 text-meta text-muted-foreground">
            {note}
          </p>
        )}
        <div className="flex items-center gap-x-3 gap-y-1.5 border-b border-border pb-2 max-md:flex-wrap">
          <div className="min-w-0 flex-1 max-md:basis-full">
            <LookTabs
              looks={looks}
              look={look}
              columns={columns}
              onLook={props.onLook}
              onChange={props.onLookChange}
              acts={acts}
            />
          </div>
          <div className="flex shrink-0 items-center gap-1 max-md:w-full">
            <LookBar
              look={look}
              columns={columns}
              onChange={change}
              aside={props.aside}
              people={people}
              linkable={acts?.linkable}
            />
            <label className="flex h-7 items-center gap-1.5 rounded-control px-2 text-muted-foreground focus-within:bg-hover">
              <Search size={14} />
              <input
                value={props.find}
                onChange={(e) => props.onFind(e.target.value)}
                placeholder={says.find}
                aria-label={says.findIn}
                className="w-24 bg-transparent text-meta text-foreground outline-none placeholder:text-placeholder max-md:w-16 focus-visible:outline-none"
              />
            </label>
            {acts && (
              <button
                type="button"
                aria-label={says.newRow}
                onClick={() => add()}
                className="ml-1 flex h-7 shrink-0 items-center gap-1 rounded-control bg-primary px-2.5 text-meta font-medium whitespace-nowrap text-primary-foreground hover:bg-primary-hover max-md:ml-auto pointer-coarse:h-touch-min"
              >
                <Plus size={14} />
                <span className="max-md:hidden">{says.newRow}</span>
              </button>
            )}
          </div>
        </div>
      </div>
      {kind === "table" && !narrow ? (
        <Grid
          {...shared}
          look={look}
          groups={groups}
          acts={acts}
          onChange={change}
          onAddRow={() => add()}
          nothing={empty ? nothing : undefined}
        />
      ) : (
        <div
          className="relative min-h-0 flex-1 overflow-auto px-8 pt-3 pb-24 ring-in max-md:px-4"
          data-scrolls=""
        >
          {empty && nothing}
          {!empty && kind === "table" && (
            <TableList
              {...shared}
              groups={groups}
              group={look.group}
              onAdd={acts && (() => add())}
              foot={(big) =>
                big?.sum
                  ? says.inAll(says.rows(rows.length), numbers.write(total(rows, big), big), big.name)
                  : says.rows(rows.length)
              }
            />
          )}
          {!empty &&
            kind === "board" &&
            (choice ? (
              <TableBoard
                {...shared}
                group={choice}
                sorted={!!look.sort.length}
                acts={
                  acts && {
                    onLane: (row, option) => acts.onCell(row, choice.id, option),
                    onMoveRow: acts.onMoveRow,
                    onAdd: (option) => add({ [choice.id]: option }),
                  }
                }
              />
            ) : (
              needs(says.needsChoice, "select")
            ))}
          {!empty && kind === "gallery" && <TableGallery {...shared} group={choice} />}
          {!empty &&
            kind === "calendar" &&
            (dates ? (
              <TableCalendar
                columns={columns}
                rows={rows}
                dates={dates}
                onOpen={onOpen}
                onAdd={acts && ((day) => add({ [dates.id]: day }))}
              />
            ) : (
              needs(says.needsDate, "date")
            ))}
          {kind === "timeline" &&
            (start ? (
              <div className="flex h-full min-h-72 flex-col gap-3">
                <div className="flex items-center gap-3">
                  <SegmentedControl
                    aria-label={says.zoom}
                    size="sm"
                    value={zoom}
                    onValueChange={(next) => setZoom(next as TimelineZoom)}
                    options={(["weeks", "months", "quarters"] as const).map((value) => ({
                      value,
                      label: says.zooms[value],
                    }))}
                  />
                  {acts && (
                    <span className="text-meta text-muted-foreground max-md:hidden">{says.dragBar}</span>
                  )}
                </div>
                <div className="min-h-0 flex-1">
                  <Timeline
                    label={says.onTimeline(title || says.untitled)}
                    zoom={zoom}
                    side={narrow ? 132 : 220}
                    empty={says.noMatch}
                    onMove={
                      acts &&
                      ((row, from, to) => {
                        acts.onCell(row, start.id, from);
                        if (look.end && look.end !== start.id) acts.onCell(row, look.end, to);
                      })
                    }
                    lanes={groups.map((group) => ({
                      id: group.id || "-",
                      name: groupBy && <GroupName {...group} />,
                      bars: group.rows.map((row) => ({
                        id: row.id,
                        name: rowName(row, columns, words),
                        ...span(row, start.id, look.end),
                        tone: choice?.options?.find((o) => o.id === row.cells[choice.id])?.color ?? "green",
                        onOpen: () => onOpen(row.id),
                      })),
                    }))}
                  />
                </div>
              </div>
            ) : (
              needs(says.needsDates, "date")
            ))}
          {kind === "chart" && props.chart}
        </div>
      )}
    </div>
  );
}
const total = (rows: readonly TableRow[], column: TableColumn) =>
  rows.reduce((sum, row) => sum + (Number(row.cells[column.id] ?? 0) || 0), 0);
/** The days of a bar. An end before its start counts as no end. */
function span(row: TableRow, start: string, end?: string): { start?: string; end?: string } {
  const day = (id?: string) => {
    const value = id && row.cells[id];
    return typeof value === "string" && value ? value : undefined;
  };
  const from = day(start) ?? day(end);
  const to = day(end) ?? from;
  return { start: from, end: from && to && to < from ? from : to };
}
const GroupName = ({ name, color, rows }: { name: string; color: string; rows: readonly TableRow[] }) => (
  <>
    <ChoiceChip name={name} color={color} />
    <span className="text-meta font-normal text-muted-foreground">{rows.length}</span>
  </>
);

interface GridProps extends TableAround {
  columns: readonly TableColumn[];
  rows: readonly TableRow[];
  look: TableLook;
  groups: ReturnType<typeof groupRows>;
  acts?: TableActs;
  onChange: (change: LookChange) => void;
  onOpen: (row: string) => void;
  onAddRow: () => void;
  /** Stands under the headings when there is no row to show. */
  nothing?: ReactNode;
}
function Grid({
  columns,
  rows,
  look,
  groups,
  acts,
  onChange,
  onOpen,
  onAddRow,
  nothing,
  ...around
}: GridProps) {
  const words = useWords();
  const says = words.table;
  const box = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const mouse = useRef(false);
  const [shut, setShut] = useState<readonly string[]>([]);
  const [naming, setNaming] = useState<string>();
  const still = () => {};
  const hands = useArrange(box, table, acts ?? { onWiden: still, onMoveColumn: still, onMoveRow: still });
  const { hold } = hands;
  // The first column names the rows, so it always shows.
  const seen = columns.filter((column, i) => !i || !look.hidden?.includes(column.id));
  const sorted = !!look.sort.length;
  const heldColumn = hold?.kind === "column" ? columns.find((column) => column.id === hold.id) : undefined;
  const heldRow = hold?.kind === "row" ? rows.find((row) => row.id === hold.id) : undefined;

  /** The edge between two names. It belongs to the column at its left. */
  const edge = (column?: TableColumn) =>
    acts &&
    column && (
      <span
        data-edge={column.id}
        data-floats=""
        aria-hidden="true"
        onPointerDown={hands.edge(column)}
        onDoubleClick={() => hands.fit(column)}
        className={cn(
          "absolute inset-y-0 -left-1 z-10 w-2 cursor-col-resize touch-none after:absolute after:inset-y-0 after:left-[3px] after:w-0.5 after:rounded-full after:transition-colors hover:after:bg-ring",
          hold?.kind === "width" && hold.id === column.id && "after:bg-ring",
        )}
      />
    );

  return (
    <div
      ref={box}
      data-scrolls=""
      className="relative min-h-0 flex-1 overflow-auto px-8 pt-3 pb-24 ring-in max-md:px-4"
    >
      <div className="relative w-max">
        <Held
          hold={hold}
          name={heldRow ? rowName(heldRow, columns, words) : (heldColumn?.name ?? "")}
          column={heldColumn}
        />
        <table
          ref={table}
          className="table-fixed border-separate border-spacing-0"
          style={{ width: seen.reduce((sum, column) => sum + hands.width(column), 40) }}
        >
          <thead>
            <tr>
              {seen.map((column, i) => {
                const sort = look.sort[0]?.column === column.id ? look.sort[0] : undefined;
                const Icon = columnIcons[column.type];
                const Way = sort?.down ? ArrowDown : ArrowUp;
                const drags = (e: PointerEvent) =>
                  !!acts &&
                  i > 0 &&
                  naming !== column.id &&
                  e.pointerType !== "touch" &&
                  !e.button &&
                  !(e.target instanceof Element && e.target.closest("[data-edge]"));
                return (
                  <th
                    key={column.id}
                    data-column={column.id}
                    scope="col"
                    aria-sort={sort && (sort.down ? "descending" : "ascending")}
                    // The menu would open on the press already, so the press only starts a drag and a click opens it.
                    onPointerDownCapture={(e) => {
                      mouse.current = drags(e);
                      if (!mouse.current) return;
                      e.stopPropagation();
                      hands.head(column)(e);
                    }}
                    onMouseDownCapture={(e) => {
                      if (!mouse.current) return;
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    className={cn(
                      "sticky top-0 z-10 h-9 border-r border-b border-border bg-background p-0 text-left font-medium",
                      heldColumn === column && "bg-accent-subtle",
                    )}
                    style={{ width: hands.width(column) }}
                  >
                    {edge(seen[i - 1])}
                    {naming === column.id ? (
                      <div className="flex h-9 items-center px-2.5">
                        <NameField
                          value={column.name}
                          onDone={(name) => {
                            setNaming(undefined);
                            if (name) acts?.onColumn(column.id, { name });
                          }}
                        />
                      </div>
                    ) : (
                      <ColumnMenu
                        column={column}
                        at={i}
                        seen={seen}
                        look={look}
                        acts={acts}
                        onChange={onChange}
                        onName={() => setNaming(column.id)}
                      >
                        <button
                          type="button"
                          className="flex h-9 w-full items-center gap-1.5 px-2.5 text-muted-foreground hover:bg-hover focus-visible:outline-offset-[-2px]"
                        >
                          <Icon size={13} className="shrink-0" />
                          <span className="truncate">{column.name}</span>
                          {sort && <Way size={12} className="shrink-0" />}
                        </button>
                      </ColumnMenu>
                    )}
                  </th>
                );
              })}
              <td className="sticky top-0 z-10 h-9 w-10 border-b border-border bg-background p-0">
                {edge(seen.at(-1))}
                {acts && (
                  <DropdownMenu
                    align="end"
                    trigger={
                      <button
                        type="button"
                        aria-label={says.addColumn}
                        className="grid h-9 w-10 place-items-center text-muted-foreground hover:bg-hover focus-visible:outline-offset-[-2px]"
                      >
                        <Plus size={15} />
                      </button>
                    }
                  >
                    {columnTypes.map((type) => {
                      const Icon = columnIcons[type];
                      return (
                        <DropdownMenuItem
                          key={type}
                          icon={<Icon size={14} />}
                          // Without linked rows there is nothing to work out from.
                          disabled={type === "rollup" && !columns.some((c) => c.type === "relation")}
                          onClick={() => setNaming(acts.onAddColumn(type))}
                        >
                          {says.types[type]}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenu>
                )}
              </td>
            </tr>
          </thead>
          <tbody>
            {!nothing &&
              groups.map((group) => {
                const closed = shut.includes(group.id);
                const ids = group.rows.map((row) => row.id);
                return (
                  <Fragment key={group.id || "-"}>
                    {group.name && (
                      <tr>
                        <td colSpan={seen.length + 1} className="h-10 border-b border-border p-0">
                          <button
                            type="button"
                            aria-expanded={!closed}
                            onClick={() =>
                              setShut(closed ? shut.filter((id) => id !== group.id) : [...shut, group.id])
                            }
                            className="sticky left-0 flex h-10 items-center gap-2 px-1.5 focus-visible:outline-offset-[-2px]"
                          >
                            <ChevronDown
                              size={14}
                              className={cn(
                                "text-muted-foreground transition-transform duration-fast",
                                closed && "-rotate-90",
                              )}
                            />
                            <GroupName {...group} />
                          </button>
                        </td>
                      </tr>
                    )}
                    {!closed &&
                      group.rows.map((row) => (
                        <Line
                          key={row.id}
                          row={row}
                          name={rowName(row, columns, words)}
                          group={group.id}
                          seen={seen}
                          acts={acts}
                          onOpen={onOpen}
                          held={heldRow === row}
                          heldColumn={heldColumn}
                          sorted={sorted}
                          onHandle={hands.row(row.id)}
                          onKeyDown={acts && rowKeys(row.id, ids, sorted, acts.onMoveRow)}
                          {...around}
                        />
                      ))}
                  </Fragment>
                );
              })}
            {acts && !nothing && (
              <tr>
                <td colSpan={seen.length + 1} className="p-0">
                  <button
                    type="button"
                    onClick={onAddRow}
                    className="flex h-9 w-full items-center gap-2 px-2.5 text-muted-foreground hover:bg-hover focus-visible:outline-offset-[-2px]"
                  >
                    <Plus size={14} />
                    {says.newRow}
                  </button>
                </td>
              </tr>
            )}
          </tbody>
          {!nothing && (
            <tfoot>
              <tr>
                {seen.map((column, i) => (
                  <td
                    key={column.id}
                    className="h-9 truncate px-2.5 text-right text-meta text-muted-foreground tabular-nums"
                  >
                    {column.sum && holds(column) === "number" ? (
                      <>
                        {says.total}{" "}
                        <span className="font-semibold text-foreground">
                          {around.numbers.write(total(rows, column), column)}
                        </span>
                      </>
                    ) : (
                      !i && <span className="float-left">{says.rows(rows.length)}</span>
                    )}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {nothing}
    </div>
  );
}

interface LineProps extends TableAround {
  row: TableRow;
  name: string;
  group: string;
  seen: readonly TableColumn[];
  acts?: TableActs;
  onOpen: (row: string) => void;
  held: boolean;
  heldColumn?: TableColumn;
  sorted: boolean;
  onHandle: ComponentProps<typeof RowHandle>["onPointerDown"];
  onKeyDown?: (e: KeyboardEvent) => void;
}
function Line({
  row,
  name,
  group,
  seen,
  acts,
  onOpen,
  held,
  heldColumn,
  sorted,
  onHandle,
  onKeyDown,
  ...around
}: LineProps) {
  const says = useWords().table;
  const floating =
    "opacity-0 transition-opacity focus-visible:opacity-100 group-hover/tr:opacity-100 pointer-coarse:opacity-100";
  return (
    <tr data-row={row.id} data-group={group} onKeyDown={onKeyDown} className="group/tr">
      {seen.map((column, i) => (
        <td
          key={column.id}
          className={cn(
            "group/td relative h-9 border-r border-b border-border p-0 group-hover/tr:bg-hover focus-within:shadow-[inset_0_0_0_1.5px_var(--ring)]",
            (held || heldColumn === column) && "bg-accent-subtle",
          )}
        >
          {acts && !i && <RowHandle sorted={sorted} held={held} onPointerDown={onHandle} />}
          {acts ? (
            <CellEditor row={row} column={column} acts={acts} {...around} />
          ) : (
            <ReadCell row={row} column={column} {...around} />
          )}
          {acts?.onFollow &&
            column.type === "number" &&
            (row.cells[column.id] ?? null) === null &&
            !row.follows?.[column.id] && (
              <button
                type="button"
                data-floats=""
                aria-label={says.followIn(column.name)}
                title={says.followHint}
                onClick={() => acts.onFollow?.(row.id, column.id)}
                className="absolute inset-y-1 left-1 grid w-7 place-items-center rounded-control text-muted-foreground opacity-0 transition-opacity group-hover/td:opacity-100 hover:bg-muted-hover hover:text-foreground focus-visible:opacity-100"
              >
                <Calculator size={13} />
              </button>
            )}
          {!i && (
            <span data-floats="" className="absolute inset-y-1 right-1 flex items-center gap-1">
              {row.page && (
                <FileText
                  size={13}
                  role="img"
                  aria-label={says.hasPage}
                  className="text-muted-foreground group-hover/tr:hidden pointer-coarse:hidden"
                />
              )}
              <button
                type="button"
                aria-label={says.openRow(name)}
                onClick={() => onOpen(row.id)}
                className={cn(
                  "reach flex h-6 items-center gap-1 rounded-badge border border-border bg-popover px-1.5 text-tiny font-medium text-muted-foreground shadow-xs hover:text-foreground",
                  floating,
                )}
              >
                <PanelTopOpen size={12} />
                <span className="pointer-coarse:sr-only">{says.open}</span>
              </button>
            </span>
          )}
        </td>
      ))}
      <td className="border-b border-border p-0">
        {acts && (
          <button
            type="button"
            aria-label={says.deleteRow(name)}
            onClick={() => acts.onDeleteRow(row.id)}
            className={cn(
              "grid h-9 w-10 place-items-center text-muted-foreground hover:text-danger-text focus-visible:outline-offset-[-2px]",
              floating,
            )}
          >
            <Trash2 size={13} />
          </button>
        )}
      </td>
    </tr>
  );
}

interface ColumnMenuProps {
  column: TableColumn;
  at: number;
  seen: readonly TableColumn[];
  look: TableLook;
  acts?: TableActs;
  onChange: (change: LookChange) => void;
  onName: () => void;
  /** The heading that opens it. */
  children: ReactElement;
}
function ColumnMenu({ column, at, seen, look, acts, onChange, onName, children }: ColumnMenuProps) {
  const says = useWords().table;
  const { id, type } = column;
  const width = widthOf(column);
  const made = madeTypes.includes(type);
  const number = holds(column) === "number" && !column.share;
  const sort = (down: boolean) => onChange({ sort: [{ column: id, down }] });
  return (
    <DropdownMenu trigger={children}>
      {acts && (
        <>
          <DropdownMenuItem onClick={onName}>{says.rename}</DropdownMenuItem>
          {!made && (
            <DropdownMenuSub label={says.type}>
              {columnTypes
                .filter((other) => !madeTypes.includes(other))
                .map((other) => {
                  const Icon = columnIcons[other];
                  return (
                    <DropdownMenuItem
                      key={other}
                      icon={<Icon size={14} />}
                      onClick={() => acts.onColumn(id, { type: other })}
                    >
                      {says.types[other]}
                    </DropdownMenuItem>
                  );
                })}
            </DropdownMenuSub>
          )}
          {type === "ai" && (
            <>
              <DropdownMenuItem icon={<Sparkles size={14} />} onClick={() => acts.onSetUp(id)}>
                {says.writes}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<RotateCcw size={14} />}
                disabled={!column.ready || !acts.onFill}
                onClick={() => acts.onFill?.(id)}
              >
                {says.fillAll}
              </DropdownMenuItem>
            </>
          )}
          {(type === "formula" || type === "rollup") && (
            <DropdownMenuItem icon={<Sigma size={14} />} onClick={() => acts.onSetUp(id)}>
              {type === "formula" ? says.changeFormula : says.changeRollup}
            </DropdownMenuItem>
          )}
          {number && (
            <>
              <DropdownMenuCheckboxItem
                checked={!!column.sum}
                onCheckedChange={(sum) => acts.onColumn(id, { sum })}
              >
                {says.showTotal}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={!!column.money}
                onCheckedChange={(money) => acts.onColumn(id, { money })}
              >
                {says.asMoney}
              </DropdownMenuCheckboxItem>
            </>
          )}
          <DropdownMenuSeparator />
        </>
      )}
      <DropdownMenuItem icon={<ArrowUp size={14} />} onClick={() => sort(false)}>
        {says.sortUp}
      </DropdownMenuItem>
      <DropdownMenuItem icon={<ArrowDown size={14} />} onClick={() => sort(true)}>
        {says.sortDown}
      </DropdownMenuItem>
      {!!look.sort.length && (
        <DropdownMenuItem onClick={() => onChange({ sort: [] })}>{says.stopSorting}</DropdownMenuItem>
      )}
      {at > 0 && (
        <DropdownMenuItem onClick={() => onChange({ hidden: [...(look.hidden ?? []), id] })}>
          {says.hide}
        </DropdownMenuItem>
      )}
      {acts && (
        <>
          <DropdownMenuSeparator />
          {at > 0 && (
            <>
              <DropdownMenuItem
                icon={<ArrowLeftToLine size={14} />}
                disabled={at < 2}
                onClick={() => acts.onMoveColumn(id, seen[at - 1]?.id ?? null)}
              >
                {says.moveLeft}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<ArrowRightToLine size={14} />}
                disabled={at === seen.length - 1}
                onClick={() => acts.onMoveColumn(id, seen[at + 2]?.id ?? null)}
              >
                {says.moveRight}
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem
            icon={<UnfoldHorizontal size={14} />}
            disabled={width >= widest}
            onClick={() => acts.onWiden(id, Math.min(widest, width + 20))}
          >
            {says.wider}
          </DropdownMenuItem>
          <DropdownMenuItem
            icon={<FoldHorizontal size={14} />}
            disabled={width <= narrowest}
            onClick={() => acts.onWiden(id, Math.max(narrowest, width - 20))}
          >
            {says.narrower}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            icon={<Trash2 size={14} />}
            variant="destructive"
            // The first column names the rows.
            disabled={!at}
            onClick={() => acts.onDeleteColumn(id)}
          >
            {says.deleteColumn}
          </DropdownMenuItem>
        </>
      )}
    </DropdownMenu>
  );
}
