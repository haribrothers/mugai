import { ArrowUpRight, Check, Link2, Link2Off, Plus, Replace, RotateCcw, Sparkles, X } from "lucide-react";
import { type KeyboardEvent, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { DropdownMenu, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator } from "#ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";
import { PersonFace } from "./issue-parts";
import {
  ChoiceChip,
  isEmpty,
  type TableAround,
  type TableColumn,
  type TableFollow,
  type TableLink,
  type TableRow,
  type TableValue,
  useCellWords,
} from "./table-parts";

/** What can be done to one cell. */
export interface TableCellActs {
  onCell: (row: string, column: string, value: string | number | boolean | null) => void;
  /** Makes a choice and gives its id back. */
  onOption: (column: string, name: string) => string;
  /** Has AI write one cell, or the whole column when no row is given. */
  onFill?: (column: string, row?: string) => void;
  /** Lets somebody pick a result of a scratchpad for the cell. */
  onFollow?: (row: string, column: string) => void;
  /** Rows of the other table that can be linked, and what happens when one is ticked or made. */
  linkable?: (column: string) => readonly TableLink[];
  onLink?: (row: string, column: string, link: { id: string; on: boolean } | { name: string }) => void;
}
interface CellProps extends TableAround {
  row: TableRow;
  column: TableColumn;
}
interface EditProps extends CellProps {
  acts: TableCellActs;
}

const plainField = "h-full w-full bg-transparent px-2.5 outline-none focus-visible:outline-none";
const linkChip =
  "max-w-40 shrink-0 truncate rounded-badge border border-border bg-surface px-1.5 py-0.5 text-meta";
const listRow =
  "flex min-h-8 w-full items-center gap-2 rounded-control px-1.5 py-1 text-left hover:bg-hover pointer-coarse:min-h-touch-min";
const findField =
  "mb-1 h-8 w-full bg-transparent px-1.5 outline-none placeholder:text-placeholder focus-visible:outline-none";
/** Enter keeps what was typed and leaves the field. */
const leave = (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key === "Enter") e.currentTarget.blur();
};

/** The share of linked rows that is ticked, as a bar with its number. */
export const ShareBar = ({ value }: { value: number }) => (
  <span className="inline-flex items-center gap-2 tabular-nums">
    <span aria-hidden="true" className="h-1.5 w-14 overflow-hidden rounded-full bg-track">
      <span className="block h-full rounded-full bg-primary" style={{ width: `${value * 100}%` }} />
    </span>
    {Math.round(value * 100)}%
  </span>
);

/** Picks a choice, or makes the one that was typed. */
function ChoiceField({ row, column, acts }: EditProps) {
  const words = useWords().table;
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const find = typed.trim().toLowerCase();
  const options = column.options ?? [];
  const now = options.find((option) => option.id === row.cells[column.id]);
  const hits = options.filter((option) => option.name.toLowerCase().includes(find));
  const fresh = !!find && !options.some((option) => option.name.toLowerCase() === find);
  const pick = (id: string | null) => {
    acts.onCell(row.id, column.id, id);
    setOpen(false);
    setTyped("");
  };
  const make = () => pick(acts.onOption(column.id, typed.trim()));
  const enter = () => {
    const [first] = hits;
    // One choice that starts with the typed letters is meant, and not a new one.
    if (first && (!fresh || (hits.length === 1 && first.name.toLowerCase().startsWith(find)))) pick(first.id);
    else if (fresh) make();
  };
  return (
    <Popover open={open} onOpenChange={setOpen} align="start">
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={words.cell(column.name, now?.name)}
            className="flex h-full w-full items-center px-2 text-left focus-visible:outline-none"
          >
            {now && <ChoiceChip {...now} />}
          </button>
        }
      />
      <PopoverContent aria-label={column.name} className="w-56 min-w-0 p-1.5 text-ui">
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && enter()}
          placeholder={words.findChoice}
          aria-label={words.findChoice}
          className={findField}
        />
        <div className="max-h-64 overflow-y-auto border-t border-border pt-1 ring-in">
          {hits.map((option) => (
            <button key={option.id} type="button" onClick={() => pick(option.id)} className={listRow}>
              <ChoiceChip {...option} />
            </button>
          ))}
          {fresh && (
            <button type="button" onClick={make} className={listRow}>
              <Plus size={14} className="text-muted-foreground" />
              {words.makeChoice(typed.trim())}
            </button>
          )}
          {now && !find && (
            <button type="button" onClick={() => pick(null)} className={cn(listRow, "text-muted-foreground")}>
              <X size={14} />
              {words.clear}
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Links rows of another table. Every tick is kept at once. */
function LinkField({ row, column, acts }: EditProps) {
  const words = useWords().table;
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const value = row.cells[column.id];
  const linked = typeof value === "object" && value ? value : [];
  if (column.gone) {
    return (
      <span className="flex h-full items-center px-2.5 text-meta text-muted-foreground">
        {words.tableGone}
      </span>
    );
  }
  const find = typed.trim().toLowerCase();
  const all = open ? (acts.linkable?.(column.id) ?? []) : [];
  const on = new Set(linked.map((link) => link.id));
  const hits = all
    .filter((link) => link.name.toLowerCase().includes(find))
    .sort((a, b) => Number(on.has(b.id)) - Number(on.has(a.id)));
  const fresh = !!find && !all.some((link) => link.name.toLowerCase() === find);
  const flip = (id: string) => acts.onLink?.(row.id, column.id, { id, on: !on.has(id) });
  const make = () => {
    acts.onLink?.(row.id, column.id, { name: typed.trim() });
    setTyped("");
  };
  return (
    <Popover open={open} onOpenChange={setOpen} align="start">
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={words.cell(column.name, linked.map((link) => link.name).join(", "))}
            className="flex h-full w-full items-center gap-1 overflow-hidden px-2 text-left focus-visible:outline-none"
          >
            {linked.map((link) => (
              <span key={link.id} className={linkChip}>
                {link.name}
              </span>
            ))}
          </button>
        }
      />
      <PopoverContent aria-label={column.name} className="w-72 min-w-0 p-1.5 text-ui">
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            if (hits[0]) flip(hits[0].id);
            else if (fresh) make();
          }}
          placeholder={words.findRow}
          aria-label={words.findRow}
          className={findField}
        />
        <div className="max-h-64 overflow-y-auto border-t border-border pt-1 ring-in">
          {hits.map((link) => (
            <button
              key={link.id}
              type="button"
              aria-pressed={on.has(link.id)}
              onClick={() => flip(link.id)}
              className={listRow}
            >
              <span
                className={cn(
                  "grid size-4 shrink-0 place-items-center rounded-mark border",
                  on.has(link.id) ? "border-primary bg-primary text-primary-foreground" : "border-input",
                )}
              >
                {on.has(link.id) && <Check size={11} strokeWidth={3} />}
              </span>
              <span className="truncate">{link.name}</span>
            </button>
          ))}
          {fresh && (
            <button type="button" onClick={make} className={listRow}>
              <Plus size={14} className="text-muted-foreground" />
              {words.makeRow(typed.trim())}
            </button>
          )}
          {!all.length && !fresh && (
            <p className="px-1.5 py-1.5 text-muted-foreground">{words.noRowsThere}</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function PersonField({ row, column, acts, people }: EditProps) {
  const words = useWords().table;
  const now = people.find((person) => person.id === row.cells[column.id]);
  return (
    <DropdownMenu
      trigger={
        <button
          type="button"
          aria-label={words.cell(column.name, now?.name)}
          className="flex h-full w-full items-center gap-2 px-2.5 text-left focus-visible:outline-none"
        >
          {now && (
            <>
              <PersonFace person={now} />
              <span className="truncate">{now.name}</span>
            </>
          )}
        </button>
      }
    >
      {people.map((person) => (
        <DropdownMenuItem
          key={person.id}
          icon={<PersonFace person={person} />}
          label={person.name}
          onClick={() => acts.onCell(row.id, column.id, person.id)}
        >
          {person.name}
        </DropdownMenuItem>
      ))}
      <DropdownMenuItem onClick={() => acts.onCell(row.id, column.id, null)}>{words.nobody}</DropdownMenuItem>
    </DropdownMenu>
  );
}

/** An amount shows with its sign, and as the plain number while somebody types it. */
function NumberField({ row, column, acts, numbers }: EditProps) {
  const now = row.cells[column.id];
  const value = typeof now === "number" ? now : null;
  const shown = value === null ? "" : numbers.write(value, column);
  const plain = value === null ? "" : numbers.plain(value);
  return (
    <input
      type="text"
      inputMode="decimal"
      key={shown}
      defaultValue={shown}
      aria-label={column.name}
      onFocus={(e) => {
        e.target.value = plain;
        e.target.select();
      }}
      onBlur={(e) => {
        const typed = e.target.value.trim();
        const next = typed === "" ? null : typed === plain ? value : (numbers.read(typed) ?? value);
        e.target.value = next === null ? "" : numbers.write(next, column);
        if (next !== value) acts.onCell(row.id, column.id, next);
      }}
      onKeyDown={(e) => {
        leave(e);
        if (e.key !== "=" || e.currentTarget.value || !acts.onFollow) return;
        e.preventDefault();
        acts.onFollow(row.id, column.id);
      }}
      className={cn(plainField, "text-right tabular-nums")}
    />
  );
}

/** What AI wrote, with a spark, and what somebody typed over it, without one. */
function WrittenField({ row, column, acts }: EditProps) {
  const words = useWords().table;
  const now = row.cells[column.id];
  const value = isEmpty(now) ? "" : String(now);
  const own = !!row.own?.includes(column.id);
  const busy = !!row.busy?.includes(column.id);
  const spark = !!value && !own;
  return (
    <div className="flex h-full items-center">
      {spark && (
        <Sparkles
          size={12}
          role="img"
          aria-label={words.byAi}
          className="ml-2.5 shrink-0 text-faint-foreground"
        />
      )}
      <input
        key={value}
        defaultValue={value}
        title={value || undefined}
        aria-label={column.name}
        placeholder={busy ? words.writing : undefined}
        onBlur={(e) => e.target.value !== value && acts.onCell(row.id, column.id, e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.value = value;
          if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
        }}
        className={cn(
          "h-full min-w-0 flex-1 bg-transparent pr-2.5 text-ellipsis outline-none focus-visible:outline-none",
          spark ? "pl-1.5" : "pl-2.5",
        )}
      />
      {acts.onFill && column.ready && (
        <button
          type="button"
          aria-label={value ? words.fillAgainIn(column.name) : words.fillIn(column.name)}
          title={own ? words.typedByYou : value ? words.fillAgain : words.fill}
          disabled={busy}
          onClick={() => acts.onFill?.(column.id, row.id)}
          className={cn(
            "mr-1 size-7 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-muted-hover hover:text-foreground focus-visible:grid group-focus-within/td:grid group-hover/td:grid",
            busy ? "grid" : "hidden",
          )}
        >
          {value ? <RotateCcw size={13} className={cn(busy && "animate-spin")} /> : <Sparkles size={13} />}
        </button>
      )}
    </div>
  );
}

/** A cell that follows a result in a scratchpad. It opens where the result is. */
function FollowField({ row, column, acts, follow, ...around }: EditProps & { follow: TableFollow }) {
  const words = useWords().table;
  const say = useCellWords(around);
  const text = say(row, column) || words.noResult;
  const value = row.cells[column.id];
  const Mark = follow.ok ? Link2 : Link2Off;
  return (
    <DropdownMenu
      align="end"
      trigger={
        <button
          type="button"
          title={follow.says}
          aria-label={words.follows(column.name, text, follow.says)}
          className={cn(
            "flex h-full w-full items-center gap-1.5 px-2.5 text-left focus-visible:outline-none",
            column.type === "number" && "text-right tabular-nums",
            !follow.ok && "text-muted-foreground",
          )}
        >
          <Mark size={12} className={cn("shrink-0", follow.ok ? "text-accent-text" : "text-marigold-text")} />
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              !follow.ok && "underline decoration-dashed underline-offset-3",
            )}
          >
            {text}
          </span>
        </button>
      }
    >
      <DropdownMenuGroup label={follow.from}>
        <DropdownMenuItem
          icon={<ArrowUpRight size={15} />}
          disabled={!follow.onOpen}
          onClick={() => follow.onOpen?.()}
        >
          {words.openPad}
        </DropdownMenuItem>
        <DropdownMenuItem
          icon={<Replace size={15} />}
          disabled={!acts.onFollow}
          onClick={() => acts.onFollow?.(row.id, column.id)}
        >
          {words.followOther}
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        icon={<Link2Off size={15} />}
        disabled={isEmpty(value)}
        onClick={() => {
          if (!isEmpty(value) && typeof value !== "object") acts.onCell(row.id, column.id, value);
        }}
      >
        {words.stopFollowing(text)}
      </DropdownMenuItem>
      <DropdownMenuItem icon={<X size={15} />} onClick={() => acts.onCell(row.id, column.id, null)}>
        {words.clear}
      </DropdownMenuItem>
    </DropdownMenu>
  );
}

/** One cell, to type in or to pick from. */
export function CellEditor(props: EditProps) {
  const { row, column, acts, people, numbers } = props;
  const words = useWords().table;
  const say = useCellWords({ people, numbers });
  const value: TableValue = row.cells[column.id] ?? null;
  const follow = row.follows?.[column.id];
  const put = (next: string | number | boolean | null) => acts.onCell(row.id, column.id, next);
  if (follow) return <FollowField {...props} follow={follow} />;
  switch (column.type) {
    case "checkbox":
      return (
        <div className="flex h-full items-center px-2.5">
          <input
            type="checkbox"
            checked={!!value}
            aria-label={column.name}
            onChange={(e) => put(e.target.checked)}
            className="size-4 accent-(--accent)"
          />
        </div>
      );
    case "number":
      return <NumberField {...props} />;
    case "date":
      return (
        <input
          type="date"
          value={typeof value === "string" ? value : ""}
          aria-label={column.name}
          onChange={(e) => put(e.target.value || null)}
          className={cn(plainField, !value && "text-placeholder")}
        />
      );
    case "formula":
    case "rollup": {
      const right = typeof value === "number" || column.type === "rollup";
      return (
        <div
          className={cn(
            "flex h-full items-center px-2.5 text-muted-foreground",
            right && "justify-end tabular-nums",
          )}
        >
          {column.share && typeof value === "number" ? (
            <ShareBar value={value} />
          ) : (
            <span className="truncate">
              {say(row, column) || (column.type === "rollup" ? words.nothing : "")}
            </span>
          )}
        </div>
      );
    }
    case "relation":
      return <LinkField {...props} />;
    case "ai":
      return <WrittenField {...props} />;
    case "select":
      return <ChoiceField {...props} />;
    case "person":
      return <PersonField {...props} />;
    default:
      return (
        <input
          value={isEmpty(value) ? "" : String(value)}
          aria-label={column.name}
          onChange={(e) => put(e.target.value)}
          className={cn(plainField, column.type === "url" && "text-accent-text underline underline-offset-2")}
        />
      );
  }
}

const readBox = "flex h-full min-h-9 items-center gap-1 overflow-hidden px-2.5";
/** What a cell holds, for somebody who can look at the table but not change it. It can be selected and copied. */
export function ReadCell({ row, column, people, numbers }: CellProps) {
  const say = useCellWords({ people, numbers });
  const value = row.cells[column.id];
  if (column.type === "checkbox") {
    return (
      <div className={readBox}>
        <input
          type="checkbox"
          checked={!!value}
          disabled
          aria-label={column.name}
          className="size-4 accent-(--accent)"
        />
      </div>
    );
  }
  if (isEmpty(value)) return <div className={readBox} />;
  if (typeof value === "object") {
    return (
      <div className={readBox}>
        {value.map((link) => (
          <span key={link.id} className={linkChip}>
            {link.name}
          </span>
        ))}
      </div>
    );
  }
  if (column.type === "select") {
    const option = column.options?.find((o) => o.id === value);
    return <div className={readBox}>{option && <ChoiceChip {...option} />}</div>;
  }
  if (column.type === "person") {
    const person = people.find((p) => p.id === value);
    return (
      <div className={cn(readBox, "gap-2")}>
        {person && <PersonFace person={person} />}
        <span className="truncate">{person?.name}</span>
      </div>
    );
  }
  if (column.type === "url") {
    // Only addresses that a browser opens safely become links.
    const safe = /^(https?|mailto):/i.test(String(value)) ? String(value) : undefined;
    return (
      <div className={readBox}>
        <a
          href={safe}
          target="_blank"
          rel="noreferrer noopener"
          className="truncate text-accent-text underline underline-offset-2"
        >
          {String(value)}
        </a>
      </div>
    );
  }
  return (
    <div className={cn(readBox, typeof value === "number" && "justify-end tabular-nums")}>
      {column.share && typeof value === "number" ? (
        <ShareBar value={value} />
      ) : (
        <span className="truncate select-text">{say(row, column)}</span>
      )}
    </div>
  );
}
