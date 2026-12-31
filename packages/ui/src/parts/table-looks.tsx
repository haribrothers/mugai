import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Eye,
  EyeOff,
  Group,
  ListFilter,
  type LucideIcon,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { type KeyboardEvent, type ReactNode, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub } from "#ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";
import { SegmentedControl } from "#ui/segmented-control";
import { NameField } from "./name-field";
import { Select } from "./select";
import {
  columnIcons,
  type FilterHow,
  holds,
  howsFor,
  lookIcons,
  type TableAround,
  type TableColumn,
  type TableFilter,
  type TableKind,
  type TableLook,
  tableKinds,
} from "./table-parts";

export type LookChange = Partial<Omit<TableLook, "id">>;
/** What can be done to the views themselves. Each one is kept with the table, for whoever opens it next. */
export interface TableLookActs {
  /** Gives the new view's id back, so that its name can be typed at once. */
  onAddLook: (kind: TableKind) => string | undefined;
  onCopyLook: (id: string) => void;
  onDeleteLook: (id: string) => void;
}
const tab =
  "flex h-7 shrink-0 items-center gap-1.5 rounded-control px-2.5 text-meta pointer-coarse:h-touch-min";
const small =
  "grid shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-hover hover:text-foreground pointer-coarse:size-touch-min";

/** What a view needs to show something at once after it turned into another kind. */
export function asKind(kind: TableKind, columns: readonly TableColumn[], look: TableLook): LookChange {
  if (kind !== "timeline" || look.start) return { kind };
  const [first, second] = columns.filter((column) => holds(column) === "date");
  return { kind, start: first?.id, end: second?.id ?? first?.id };
}

export interface LookTabsProps {
  looks: readonly TableLook[];
  look: TableLook;
  columns: readonly TableColumn[];
  onLook: (id: string) => void;
  onChange: (id: string, change: LookChange) => void;
  /** Left out, the views can be opened and nothing more. */
  acts?: TableLookActs;
}
/** The saved views, side by side. */
export function LookTabs({ looks, look, columns, onLook, onChange, acts }: LookTabsProps) {
  const words = useWords().table;
  const [naming, setNaming] = useState<string>();
  return (
    <div
      role="group"
      aria-label={words.views}
      className="no-bar flex min-w-0 items-center gap-0.5 overflow-x-auto"
    >
      {looks.map((one) => {
        const Icon = lookIcons[one.kind];
        const on = one.id === look.id;
        if (naming === one.id) {
          return (
            <span key={one.id} className="flex h-7 w-32 shrink-0 items-center px-1.5 text-meta">
              <NameField
                value={one.name}
                onDone={(name) => {
                  setNaming(undefined);
                  if (name) onChange(one.id, { name });
                }}
              />
            </span>
          );
        }
        return (
          <span
            key={one.id}
            className={cn("flex shrink-0 items-center rounded-control", on && "bg-nav-active")}
          >
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onLook(one.id)}
              className={cn(
                tab,
                "focus-visible:outline-offset-[-2px]",
                on ? cn("font-medium", acts && "pr-1") : "text-muted-foreground hover:bg-hover",
              )}
            >
              <Icon size={14} />
              {one.name}
            </button>
            {on && acts && (
              <DropdownMenu
                trigger={
                  <button
                    type="button"
                    aria-label={words.viewOptions(one.name)}
                    className={cn(small, "h-7 w-6 focus-visible:outline-offset-[-2px]")}
                  >
                    <ChevronDown size={13} />
                  </button>
                }
              >
                <DropdownMenuItem onClick={() => setNaming(one.id)}>{words.rename}</DropdownMenuItem>
                <DropdownMenuSub label={words.showAs}>
                  {tableKinds.map((kind) => {
                    const Kind = lookIcons[kind];
                    const plain = one.name === words.kinds[one.kind];
                    return (
                      <DropdownMenuItem
                        key={kind}
                        icon={<Kind size={14} />}
                        onClick={() =>
                          onChange(one.id, {
                            ...asKind(kind, columns, one),
                            // A name that somebody chose stays.
                            ...(plain ? { name: words.kinds[kind] } : {}),
                          })
                        }
                      >
                        {words.kinds[kind]}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuSub>
                <DropdownMenuItem onClick={() => acts.onCopyLook(one.id)}>{words.duplicate}</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  icon={<Trash2 size={14} />}
                  variant="destructive"
                  disabled={looks.length < 2}
                  onClick={() => acts.onDeleteLook(one.id)}
                >
                  {words.deleteView}
                </DropdownMenuItem>
              </DropdownMenu>
            )}
          </span>
        );
      })}
      {acts && (
        <DropdownMenu
          trigger={
            <button
              type="button"
              aria-label={words.addView}
              title={words.addView}
              className={cn(small, "size-7 focus-visible:outline-offset-[-2px]")}
            >
              <Plus size={14} />
            </button>
          }
        >
          {tableKinds.map((kind) => {
            const Icon = lookIcons[kind];
            return (
              <DropdownMenuItem
                key={kind}
                icon={<Icon size={14} />}
                onClick={() => setNaming(acts.onAddLook(kind))}
              >
                {words.kinds[kind]}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenu>
      )}
    </div>
  );
}

interface BarButtonProps {
  icon: LucideIcon;
  name: string;
  /** What fits beside the icon. */
  short?: string;
  on: boolean;
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
  children: ReactNode;
}
const BarButton = ({
  icon: Icon,
  name,
  short,
  on,
  label,
  open,
  onOpenChange,
  className = "w-105",
  children,
}: BarButtonProps) => (
  <Popover open={open} onOpenChange={onOpenChange} align="end">
    <PopoverTrigger
      render={
        <button
          type="button"
          aria-label={name}
          title={name}
          className={cn(
            tab,
            on ? "bg-accent-subtle text-accent-text" : "text-muted-foreground hover:bg-hover",
          )}
        >
          <Icon size={14} />
          <span className={cn("max-w-28 truncate", !on && "max-xl:hidden")}>{short ?? name}</span>
        </button>
      }
    />
    <PopoverContent
      aria-label={label}
      className={cn("max-w-[calc(100vw-24px)] min-w-0 p-3 text-ui", className)}
    >
      {children}
    </PopoverContent>
  </Popover>
);
const more =
  "mt-2 flex h-8 items-center gap-1.5 rounded-control px-2 text-muted-foreground hover:bg-hover hover:text-foreground pointer-coarse:h-touch-min";
const cross = cn(small, "size-8");
const box =
  "h-8 min-w-0 flex-1 rounded-control border border-input bg-surface px-2.5 pointer-coarse:h-touch-min";
const listRow =
  "flex min-h-8 items-center gap-2 rounded-control px-2 text-left pointer-coarse:min-h-touch-min";

/** The arrow keys go from one line of a list to the next. */
const upAndDown = (e: KeyboardEvent<HTMLElement>) => {
  const way = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
  if (!way) return;
  e.preventDefault();
  const all = [...e.currentTarget.querySelectorAll("button")];
  const at = all.findIndex((one) => one.matches(":focus"));
  all[(at + way + all.length) % all.length]?.focus();
};

interface FilterValueProps extends Pick<TableAround, "people"> {
  filter: TableFilter;
  column: TableColumn;
  /** The rows that a column of linked rows can have. */
  linkable?: (column: string) => readonly { id: string; name: string }[];
  onValue: (value: string) => void;
}
function FilterValue({ filter, column, people, linkable, onValue }: FilterValueProps) {
  const words = useWords().table;
  const kind = holds(column);
  if (filter.how === "empty" || filter.how === "filled") return <span className="flex-1" />;
  const pairs = (all: readonly { id: string; name: string }[]) => all.map((x) => [x.id, x.name] as const);
  const list =
    kind === "yes"
      ? ([
          ["yes", words.isTicked],
          ["no", words.isNotTicked],
        ] as const)
      : column.type === "select"
        ? pairs(column.options ?? [])
        : column.type === "person"
          ? pairs(people)
          : column.type === "relation"
            ? pairs(linkable?.(column.id) ?? [])
            : undefined;
  if (list) {
    return (
      <Select
        label={words.value}
        className="min-w-0 flex-1"
        value={filter.value ?? ""}
        onChange={onValue}
        options={[["", words.choose], ...list]}
      />
    );
  }
  const today = filter.value === "today";
  return (
    <input
      aria-label={words.value}
      type={kind === "date" && !today ? "date" : "text"}
      inputMode={kind === "number" ? "decimal" : undefined}
      value={today ? words.today : (filter.value ?? "")}
      onFocus={() => today && onValue("")}
      onChange={(e) => onValue(kind === "number" ? e.target.value.replace(/[^\d.-]/g, "") : e.target.value)}
      placeholder={kind === "number" ? words.someNumber : words.someWords}
      className={box}
    />
  );
}

export interface LookBarProps extends Pick<TableAround, "people"> {
  look: TableLook;
  columns: readonly TableColumn[];
  onChange: (change: LookChange) => void;
  /** The filters are put aside for now, so their button doesn't look on. */
  aside?: boolean;
  linkable?: FilterValueProps["linkable"];
}
/** Filter, sort, group and hide, for the open view. */
export function LookBar({ look, columns, onChange, aside, people, linkable }: LookBarProps) {
  const words = useWords().table;
  const [open, setOpen] = useState<string>();
  const at = (name: string) => ({
    open: open === name,
    onOpenChange: (on: boolean) => setOpen(on ? name : undefined),
  });
  const find = (id?: string) => columns.find((column) => column.id === id);
  const pairs = columns.map((column) => [column.id, column.name] as const);
  const { kind } = look;

  const filters = look.filters.flatMap((filter) => {
    const column = find(filter.column);
    return column ? [{ filter, column }] : [];
  });
  const fix = (id: string, change: Partial<TableFilter>) =>
    onChange({ filters: look.filters.map((f) => (f.id === id ? { ...f, ...change } : f)) });
  const addFilter = () => {
    const column = columns.find((c) => c.type === "select") ?? columns[0];
    const how = column && howsFor(column)[0];
    if (!column || !how) return;
    // The smallest number that no filter has yet.
    let n = look.filters.length + 1;
    while (look.filters.some((f) => f.id === `f${n}`)) n++;
    onChange({ filters: [...look.filters, { id: `f${n}`, column: column.id, how }] });
  };

  const sorts = look.sort;
  const free = pairs.filter(([id]) => !sorts.some((sort) => sort.column === id));
  const groupable = columns.filter((column) =>
    kind === "board"
      ? column.type === "select"
      : ["select", "person", "checkbox", "relation", "date", "text"].includes(column.type),
  );
  const by = find(look.group);
  const groupedBy = look.group ?? (kind === "board" ? groupable[0]?.id : undefined) ?? "";
  const hidden = look.hidden ?? [];
  const dates = columns.filter((c) => holds(c) === "date").map((c) => [c.id, c.name] as const);

  return (
    <div className="flex items-center gap-0.5">
      <BarButton
        {...at("filter")}
        icon={ListFilter}
        name={filters.length ? words.filters(filters.length) : words.filter}
        short={filters.length ? String(filters.length) : undefined}
        on={!!filters.length && !aside}
        label={words.filtersLabel}
        className="w-120"
      >
        {filters.length > 1 && (
          <div className="mb-2.5 flex items-center gap-2 text-muted-foreground">
            {words.rowsThatMatch}
            <SegmentedControl
              aria-label={words.whichFilters}
              size="sm"
              value={look.any ? "any" : "all"}
              onValueChange={(value) => onChange({ any: value === "any" })}
              options={[
                { value: "all", label: words.all },
                { value: "any", label: words.any },
              ]}
            />
          </div>
        )}
        {!filters.length && <p className="px-1 text-muted-foreground">{words.everyRow}</p>}
        <ul className="grid gap-2">
          {filters.map(({ filter, column }) => (
            <li
              key={filter.id}
              className="flex items-center gap-1.5 max-md:flex-wrap max-md:border-b max-md:border-border max-md:pb-2"
            >
              <Select
                label={words.column}
                className="w-32 min-w-0"
                value={column.id}
                onChange={(id) => {
                  const next = find(id);
                  const how = next && howsFor(next)[0];
                  if (how) fix(filter.id, { column: id, how, value: undefined });
                }}
                options={pairs}
              />
              <Select
                label={words.how}
                className="w-28 min-w-0"
                value={filter.how}
                onChange={(how) => fix(filter.id, { how: how as FilterHow })}
                options={howsFor(column).map((how) => [how, words.hows[how]] as const)}
              />
              <FilterValue
                filter={filter}
                column={column}
                people={people}
                linkable={linkable}
                onValue={(value) => fix(filter.id, { value })}
              />
              {holds(column) === "date" &&
                filter.how !== "empty" &&
                filter.how !== "filled" &&
                filter.value !== "today" && (
                  <button
                    type="button"
                    onClick={() => fix(filter.id, { value: "today" })}
                    className="h-8 shrink-0 rounded-control px-2 text-meta text-muted-foreground hover:bg-hover"
                  >
                    {words.today}
                  </button>
                )}
              <button
                type="button"
                aria-label={words.removeFilter(column.name)}
                onClick={() => onChange({ filters: look.filters.filter((f) => f.id !== filter.id) })}
                className={cross}
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={addFilter} className={more}>
          <Plus size={14} />
          {words.addFilter}
        </button>
      </BarButton>

      {kind !== "chart" && kind !== "calendar" && (
        <BarButton
          {...at("sort")}
          icon={ArrowUpDown}
          name={sorts[0] ? words.sortedBy(find(sorts[0].column)?.name ?? "") : words.sort}
          short={sorts.length ? String(sorts.length) : undefined}
          on={!!sorts.length}
          label={words.sorting}
        >
          {!sorts.length && <p className="px-1 text-muted-foreground">{words.ownOrder}</p>}
          <ul className="grid gap-2">
            {sorts.map((sort, i) => {
              const put = (change: Partial<typeof sort>) =>
                onChange({ sort: sorts.map((x) => (x === sort ? { ...x, ...change } : x)) });
              const Way = sort.down ? ArrowDown : ArrowUp;
              return (
                <li key={sort.column} className="flex items-center gap-1.5">
                  <span className="w-10 pl-1 text-muted-foreground">{i ? words.andThen : words.by}</span>
                  <Select
                    label={words.column}
                    className="min-w-0 flex-1"
                    value={sort.column}
                    onChange={(column) => put({ column })}
                    options={pairs.filter(
                      ([id]) => id === sort.column || !sorts.some((x) => x.column === id),
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => put({ down: !sort.down })}
                    className="flex h-8 w-28 items-center gap-1.5 rounded-control border border-input bg-surface px-2.5 hover:border-input-hover pointer-coarse:h-touch-min"
                  >
                    <Way size={14} />
                    {sort.down ? words.goingDown : words.goingUp}
                  </button>
                  <button
                    type="button"
                    aria-label={words.removeSort}
                    onClick={() => onChange({ sort: sorts.filter((x) => x !== sort) })}
                    className={cross}
                  >
                    <X size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
          {sorts.length < 3 && free[0] && (
            <button
              type="button"
              onClick={() => free[0] && onChange({ sort: [...sorts, { column: free[0][0] }] })}
              className={more}
            >
              <Plus size={14} />
              {sorts.length ? words.thenBy : words.sortBy}
            </button>
          )}
        </BarButton>
      )}

      {(kind === "table" || kind === "board" || kind === "timeline") && (
        <BarButton
          {...at("group")}
          icon={Group}
          name={by && kind !== "board" ? words.groupedBy(by.name) : words.group}
          short={by && kind !== "board" ? by.name : undefined}
          on={!!by && kind !== "board"}
          label={words.groups}
          className="w-64"
        >
          <div
            role="radiogroup"
            aria-label={words.groupBy}
            onKeyDown={upAndDown}
            className="-m-1.5 grid max-h-72 overflow-y-auto"
          >
            {[...(kind === "board" ? [] : [null]), ...groupable].map((column) => {
              const on = groupedBy === (column?.id ?? "");
              const Icon = column ? columnIcons[column.type] : X;
              return (
                <button
                  key={column?.id ?? ""}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    onChange({ group: column?.id });
                    setOpen(undefined);
                  }}
                  className={cn(
                    listRow,
                    "focus-visible:outline-offset-[-2px]",
                    on ? "bg-accent-subtle text-accent-text" : "hover:bg-hover",
                  )}
                >
                  <Icon size={14} />
                  {column?.name ?? words.noGroups}
                </button>
              );
            })}
          </div>
        </BarButton>
      )}

      {kind === "table" && (
        <BarButton
          {...at("columns")}
          icon={SlidersHorizontal}
          name={hidden.length ? words.hidden(hidden.length) : words.columns}
          short={hidden.length ? String(hidden.length) : undefined}
          on={!!hidden.length}
          label={words.columns}
          className="w-64"
        >
          <div className="-m-1.5 grid max-h-80 overflow-y-auto">
            {columns.map((column, i) => {
              const off = hidden.includes(column.id);
              const Icon = columnIcons[column.type];
              const Seen = off ? EyeOff : Eye;
              return (
                <button
                  key={column.id}
                  type="button"
                  aria-pressed={!off}
                  // The first column names the rows, so it always shows.
                  disabled={!i}
                  onClick={() =>
                    onChange({
                      hidden: off ? hidden.filter((id) => id !== column.id) : [...hidden, column.id],
                    })
                  }
                  className={cn(
                    listRow,
                    "enabled:hover:bg-hover focus-visible:outline-offset-[-2px]",
                    off && "text-muted-foreground",
                  )}
                >
                  <Icon size={14} />
                  <span className="min-w-0 flex-1 truncate">{column.name}</span>
                  {i > 0 && <Seen size={14} />}
                </button>
              );
            })}
          </div>
        </BarButton>
      )}

      {kind === "timeline" && (
        <BarButton
          {...at("dates")}
          icon={SlidersHorizontal}
          name={words.dates}
          on={false}
          label={words.dates}
          className="w-64"
        >
          {dates.length ? (
            <div className="grid gap-3">
              {(
                [
                  [words.startsOn, "start"],
                  [words.endsOn, "end"],
                ] as const
              ).map(([label, key]) => (
                <div key={key} className="grid gap-1.5">
                  <span aria-hidden="true">{label}</span>
                  <Select
                    label={label}
                    className="w-full"
                    value={look[key] ?? ""}
                    onChange={(id) => onChange({ [key]: id })}
                    options={dates}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">{words.noDates}</p>
          )}
        </BarButton>
      )}
    </div>
  );
}
