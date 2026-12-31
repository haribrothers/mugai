import { ArrowUpRight, KeyRound, X } from "lucide-react";
import { createContext, type MouseEvent, type ReactNode, useContext, useState } from "react";
import type { IssueState } from "#lib/types";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Avatar } from "#ui/avatar";
import { DropdownMenu, DropdownMenuItem } from "#ui/dropdown-menu";
import { statePart } from "./issue-parts";
import { ItemMark, type MarkedItem } from "./item-mark";
import { PriorityMark } from "./priority-mark";
import { StateMark } from "./state-mark";

/** What a page shows of another item. */
export interface PageItem extends MarkedItem {
  title: string;
  trashed?: boolean;
  /** For an issue: its key, how urgent it is, when it is due in words, and the name of who does it. */
  key?: string;
  priority?: number;
  due?: string;
  assignee?: string;
  /** One line about it, under its title. */
  note?: string;
  /** A small picture of what is in it, for a canvas, a table or an image. */
  picture?: ReactNode;
}
/** What blocks ask of the app around the page. */
export interface PageAround {
  /** Looks up an item. Nothing means that it is gone, or not open to this person. */
  items?: (id: string) => PageItem | undefined;
  /** Opens an item, here or beside the page. */
  onOpen?: (id: string, beside: boolean) => void;
  /** In a team nobody learns whether something was deleted or is only closed to them. */
  team?: boolean;
  /** Asks to be let in to something that is closed. */
  onAsk?: (id: string) => void;
  /** The statuses an issue can have. With `onState` its card can change it. */
  states?: (id: string) => readonly IssueState[];
  onState?: (id: string, state: string) => void;
}
export const PageAroundContext = createContext<PageAround>({});

const beside = (e: MouseEvent) => e.metaKey || e.altKey;

/** An item in a sentence: its icon and its title. */
export function PageMention({ id }: { id: string }) {
  const { items, onOpen, team, onAsk } = useContext(PageAroundContext);
  const words = useWords();
  const item = items?.(id);
  if (!item) {
    const look = "rounded-badge bg-muted px-1.5 text-muted-foreground";
    if (!team) return <span className={cn(look, "line-through")}>{words.page.deleted}</span>;
    if (!onAsk) return <span className={look}>{words.page.closed}</span>;
    return (
      <button
        type="button"
        onClick={() => onAsk(id)}
        className={cn(look, "inline text-left hover:text-foreground")}
      >
        {words.page.closed}
      </button>
    );
  }
  const { trashed, title } = item;
  return (
    <button
      type="button"
      onClick={(e) => onOpen?.(id, beside(e))}
      title={trashed ? words.page.trashed : words.page.beside(words.kinds[item.type])}
      aria-label={trashed ? words.page.trashedName(title) : undefined}
      className={cn(
        "inline max-w-full rounded-mark text-left leading-snug font-medium decoration-1 hover:bg-hover",
        trashed
          ? "text-muted-foreground line-through"
          : "underline decoration-border underline-offset-3 hover:decoration-current",
      )}
    >
      <span className={cn("mr-1 inline-block align-[-0.14em]", trashed && "opacity-60")}>
        <ItemMark item={item} size={15} />
      </span>
      {title}
      {!trashed && item.key && (
        <>
          {" "}
          <span className="text-[0.85em] font-normal text-muted-foreground">{item.key}</span>
        </>
      )}
      {!trashed && item.type === "secret" && (
        <span aria-hidden="true" className="ml-1 font-mono text-[0.8em] text-muted-foreground">
          ••••
        </span>
      )}
    </button>
  );
}

/** The line that stands where a card was. It can be taken off the page. */
function Missing({
  children,
  onOpen,
  onRemove,
}: {
  children: ReactNode;
  onOpen?: () => void;
  onRemove?: () => void;
}) {
  const words = useWords().page;
  const row = "flex min-h-11 min-w-0 flex-1 items-center gap-2.5 px-3";
  return (
    <div className="my-2 flex min-h-11 items-center gap-1 rounded-card border border-dashed border-input pr-1.5 text-ui text-muted-foreground">
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          className={cn(row, "rounded-card text-left hover:text-foreground")}
        >
          {children}
        </button>
      ) : (
        <span className={row}>{children}</span>
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={words.takeOff}
          title={words.takeOff}
          onClick={onRemove}
          className="grid size-7 shrink-0 place-items-center rounded-control hover:bg-hover hover:text-foreground pointer-coarse:size-touch-min"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

function IssueStatus({ id, item, state }: { id: string; item: PageItem; state: IssueState }) {
  const { states, onState } = useContext(PageAroundContext);
  const words = useWords().page;
  const all = states?.(id) ?? [];
  const mark = <ItemMark item={item} size={15} />;
  const place = "grid size-6 shrink-0 place-items-center";
  if (!onState || !all.length) return <span className={place}>{mark}</span>;
  return (
    <DropdownMenu
      align="start"
      trigger={
        <button
          type="button"
          aria-label={`${words.changeState}, ${state.name}`}
          title={words.changeState}
          className={cn(place, "rounded-full hover:bg-muted-hover")}
        >
          {mark}
        </button>
      }
    >
      {all.map((s) => (
        <DropdownMenuItem
          key={s.id}
          label={s.name}
          icon={<StateMark state={s} part={statePart(all, s)} />}
          onClick={() => onState(id, s.id)}
        >
          {s.name}
        </DropdownMenuItem>
      ))}
    </DropdownMenu>
  );
}

/** An item as a card of its own: an issue in one line, others with a picture of what is in them. */
export function PageCard({ id, onRemove }: { id: string; onRemove?: () => void }) {
  const { items, onOpen, team, onAsk } = useContext(PageAroundContext);
  const words = useWords();
  const item = items?.(id);
  if (!item)
    return (
      <Missing onOpen={team && onAsk ? () => onAsk(id) : undefined} onRemove={onRemove}>
        <span className={cn("truncate", !team && "line-through")}>
          {team ? words.page.closed : words.page.deleted}
        </span>
      </Missing>
    );
  const open = (e: MouseEvent) => onOpen?.(id, beside(e));
  if (item.trashed)
    return (
      <Missing onOpen={() => onOpen?.(id, false)} onRemove={onRemove}>
        <span className="opacity-60">
          <ItemMark item={item} size={18} />
        </span>
        <span className="truncate" title={item.title}>
          {words.page.trashed}
        </span>
      </Missing>
    );
  const edge =
    "rounded-card border border-border bg-surface text-ui transition-colors hover:border-input-hover";
  if (item.type === "issue")
    return (
      <div className={cn(edge, "my-2 flex min-h-11 items-center gap-2.5 px-3")}>
        {item.state && <IssueStatus id={id} item={item} state={item.state} />}
        <button
          type="button"
          onClick={open}
          className="flex min-h-6 min-w-0 flex-1 items-center gap-2 rounded-mark text-left pointer-coarse:min-h-11"
        >
          <span className="shrink-0 text-muted-foreground tabular-nums">{item.key}</span>
          <span className="truncate font-medium">{item.title}</span>
        </button>
        <span className="text-meta text-muted-foreground">{item.state?.name}</span>
        {item.priority !== undefined && (
          <span
            role="img"
            aria-label={words.issue.priorities[item.priority as 0]}
            title={words.issue.priorities[item.priority as 0]}
            className="text-muted-foreground"
          >
            <PriorityMark priority={item.priority} />
          </span>
        )}
        {item.due && <span className="text-meta text-muted-foreground">{item.due}</span>}
        {item.assignee && <Avatar name={item.assignee} size="xs" title={item.assignee} />}
      </div>
    );
  const kind = words.kinds[item.type];
  return (
    <div className={cn(edge, "group/e my-3 overflow-hidden")}>
      <button
        type="button"
        aria-label={item.picture ? `${kind}, ${item.title}` : undefined}
        onClick={open}
        className="flex min-h-11 w-full items-center gap-2.5 px-3 text-left focus-visible:-outline-offset-2"
      >
        <ItemMark item={item} size={20} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{item.title}</span>
          {!item.picture && item.type !== "secret" && (
            <span className="block truncate text-meta text-muted-foreground">{item.note ?? kind}</span>
          )}
        </span>
        {item.type === "secret" && (
          <span className="flex items-center gap-1.5 text-meta text-muted-foreground">
            <KeyRound size={13} aria-hidden="true" />
            {words.page.hidden}
          </span>
        )}
        <ArrowUpRight
          size={15}
          aria-hidden="true"
          className="text-muted-foreground opacity-0 transition-opacity group-hover/e:opacity-100"
        />
      </button>
      {item.picture && (
        // The title above does the same for the keyboard and for a screen reader.
        <div
          aria-hidden="true"
          inert
          className={cn("border-t border-border", item.type === "canvas" ? "h-64 bg-canvas-ground" : "h-44")}
        >
          {item.picture}
        </div>
      )}
    </div>
  );
}

export interface PagePictureProps {
  /** The address to show, or why there is none yet. */
  src: string | "later" | "offline";
  alt: string;
  width?: number;
  height?: number;
}
/** A picture on a page. Where it isn't there, its place keeps its size and says why. */
export function PagePicture({ src, alt, width, height }: PagePictureProps) {
  const words = useWords().cover;
  const [broken, setBroken] = useState("");
  const why =
    src === "later" || src === "offline" ? words[src] : !src || broken === src ? words.broken : null;
  if (why)
    return (
      <div
        role="img"
        aria-label={alt ? `${alt}. ${why}` : why}
        className="my-2 grid max-w-full place-items-center rounded-card border border-dashed border-input bg-muted px-4 text-center text-ui text-muted-foreground"
        style={{ width, height: height ?? 150 }}
      >
        {why}
      </div>
    );
  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      draggable={false}
      onError={() => setBroken(src)}
      className="my-2 block h-auto max-w-full rounded-card"
    />
  );
}
