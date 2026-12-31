import { Check, MessageCircle, MessageCirclePlus, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { useCanvasGround } from "#lib/canvas-context";
import { tabKeys } from "#lib/keys";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Avatar } from "#ui/avatar";
import { IconButton } from "./icon-button";

export interface CanvasMessage {
  /** The name of who wrote it. */
  by: string;
  text: string;
  /** In words, such as "5 h ago". */
  when: string;
  /** Deleted while its answers stay: it says "This comment was deleted". */
  gone?: boolean;
}
/** What a canvas keeps for one comment. */
export interface CanvasCommentProps {
  /** The first one starts the thread. */
  messages: CanvasMessage[];
  /** Settled: out of the way, and kept. */
  resolved?: boolean;
  /** Its thread shows beside it. */
  open?: boolean;
  onOpen?: (open: boolean) => void;
  /** Without it nobody can answer here. */
  onReply?: (text: string) => void;
  onSettle?: (settled: boolean) => void;
  /** Deletes one message. The first one takes the thread along. */
  onDelete?: (index: number) => void;
  /** Whether a message can be deleted. Default: every one. */
  mayDelete?: (index: number) => boolean;
}
const firstName = (name: string) => name.split(" ")[0];

/** A comment pinned to a spot. Its lower left corner points at what it is about, and it keeps its size while the canvas gets smaller. */
export function CanvasComment({
  messages,
  resolved,
  open,
  onOpen,
  onReply,
  onSettle,
  onDelete,
  mayDelete = () => true,
}: CanvasCommentProps) {
  const words = useWords().canvas;
  const { zoom } = useCanvasGround();
  const [text, setText] = useState("");
  const pin = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const was = useRef(!!open);
  // Opening goes on with the answer, and closing comes back to the comment.
  useEffect(() => {
    if (open && !was.current) field.current?.focus({ preventScroll: true });
    was.current = !!open;
  }, [open]);
  const close = () => {
    onOpen?.(false);
    pin.current?.focus({ preventScroll: true });
  };
  // Seen from far away it gets a little smaller, or it would hide the drawing.
  const small = open ? 1 : clamp(zoom / 0.6, 0.6, 1);
  const there = messages.filter((m) => !m.gone).length;
  const removable = (i: number) => !!onDelete && !messages[i]?.gone && mayDelete(i);
  return (
    <div className="relative size-8 origin-bottom-left" style={{ transform: `scale(${1 / zoom})` }}>
      <button
        ref={pin}
        type="button"
        aria-expanded={!!open}
        aria-label={words.commentBy(firstName(messages[0]?.by ?? "") ?? "", there, !!resolved)}
        title={messages.at(-1)?.text}
        onClick={(e) => {
          e.stopPropagation();
          onOpen?.(!open);
        }}
        className={cn(
          "reach cv-pin grid size-8 origin-bottom-left place-items-center text-meta font-semibold shadow-segment transition-transform duration-fast hover:scale-110",
          resolved ? "bg-muted text-muted-foreground" : "bg-marigold text-marigold-foreground",
          open && "outline-2 outline-offset-2 outline-ring",
        )}
        style={{ scale: small }}
      >
        {resolved ? <Check size={14} aria-hidden="true" /> : there || <Plus size={14} aria-hidden="true" />}
      </button>
      {open && (
        <div
          role="group"
          aria-label={words.thread}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.stopPropagation();
            close();
          }}
          className="mg-pop absolute top-0 left-10 w-64 cursor-default rounded-overlay border border-border bg-popover p-3 text-ui shadow-overlay"
        >
          <div className="grid max-h-56 gap-2.5 overflow-y-auto">
            {messages.map((m, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a message is known by its place in the thread
              <div key={i} className="group/row relative flex gap-2">
                <Avatar name={m.by} size="sm" />
                <div className="min-w-0">
                  <span className="font-medium">{firstName(m.by)}</span>{" "}
                  <span className="text-tiny text-muted-foreground">{m.when}</span>
                  <p className={cn("break-words", m.gone && "text-muted-foreground")}>
                    {m.gone ? words.deleted : m.text}
                  </p>
                </div>
                {i > 0 && removable(i) && (
                  <button
                    type="button"
                    aria-label={words.deleteAnswer}
                    title={words.deleteAnswer}
                    onClick={() => onDelete?.(i)}
                    className="reach absolute top-0 right-0 grid size-6 place-items-center rounded-control bg-popover text-muted-foreground opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 hover:text-foreground pointer-coarse:opacity-100"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
          {onReply && (
            <form
              className={cn(messages.length > 0 && "mt-2.5")}
              onSubmit={(e) => {
                e.preventDefault();
                if (!text.trim()) return;
                onReply(text.trim());
                setText("");
              }}
            >
              <input
                ref={field}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={messages.length ? words.reply : words.sayHere}
                aria-label={messages.length ? words.reply : words.sayHere}
                className="h-8 w-full rounded-control border border-input bg-surface px-2.5 placeholder:text-muted-foreground"
              />
            </form>
          )}
          {messages.length > 0 && (onSettle || removable(0)) && (
            <div className="mt-2 flex items-center justify-between text-meta">
              {onSettle && (
                <button
                  type="button"
                  onClick={() => onSettle(!resolved)}
                  className="reach font-medium text-accent-text hover:underline"
                >
                  {resolved ? words.openAgain : words.settle}
                </button>
              )}
              {removable(0) && (
                <button
                  type="button"
                  onClick={() => onDelete?.(0)}
                  className="reach ml-auto text-muted-foreground hover:text-danger-text hover:underline"
                >
                  {words.delete}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export interface CanvasThread {
  id: string;
  by: string;
  when: string;
  text: string;
  /** What it is about, such as "On Payments". Left out: the whole canvas. */
  where?: string;
  replies?: number;
  /** When the last answer came, in words. */
  last?: string;
  settled?: boolean;
  gone?: boolean;
}
export interface CanvasCommentsProps {
  /** Every comment, the newest first. */
  threads: CanvasThread[];
  /** The one that is open on the canvas. */
  at?: string;
  /** Goes to a comment that is pinned to a spot. */
  onGo: (id: string) => void;
  onClose: () => void;
  /** The rest is left out for somebody who may only read. */
  onPin?: () => void;
  onAdd?: (text: string) => void;
  onSettle?: (id: string, settled: boolean) => void;
  onDelete?: (id: string) => void;
  mayDelete?: (id: string) => boolean;
  className?: string;
}
/** Every comment on a canvas in one list: the ones pinned to a spot, and the ones about all of it. */
export function CanvasComments({
  threads,
  at,
  onGo,
  onClose,
  onPin,
  onAdd,
  onSettle,
  onDelete,
  mayDelete = () => true,
  className,
}: CanvasCommentsProps) {
  const all = useWords();
  const words = all.canvas;
  const [settled, setSettled] = useState(false);
  const [text, setText] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const shown = threads.filter((t) => !!t.settled === settled);
  useEffect(() => {
    if (at)
      list.current?.querySelector(`[data-thread="${CSS.escape(at)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [at]);
  const add = () => {
    if (!text.trim()) return;
    onAdd?.(text.trim());
    setText("");
    setSettled(false);
  };
  return (
    <section
      aria-label={words.comments}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        onClose();
      }}
      className={cn(
        "mg-pop flex w-[320px] flex-col overflow-hidden rounded-overlay border border-border bg-popover text-ui shadow-overlay",
        className,
      )}
    >
      <header className="flex items-center gap-0.5 pt-2.5 pr-2 pb-1.5 pl-3.5">
        <h2 className="flex-1 font-semibold">{words.comments}</h2>
        {onPin && (
          <IconButton label={words.commentOnSpot} shortcut="C" onClick={onPin}>
            <MessageCirclePlus size={16} aria-hidden="true" />
          </IconButton>
        )}
        <IconButton label={all.close} onClick={onClose}>
          <X size={15} aria-hidden="true" />
        </IconButton>
      </header>
      <CommentTabs
        settled={settled}
        onPick={setSettled}
        open={threads.filter((t) => !t.settled).length}
        done={threads.filter((t) => t.settled).length}
        className="mx-3 pb-2"
      />
      <ul ref={list} className="min-h-0 flex-1 overflow-y-auto border-t border-border p-1.5">
        {shown.map((t) => (
          <li
            key={t.id}
            data-thread={t.id}
            className={cn(
              "group/row relative flex gap-2.5 rounded-control px-2 py-2.5",
              t.where && "hover:bg-hover",
              at === t.id && "bg-accent-subtle hover:bg-accent-subtle",
            )}
          >
            <Avatar name={t.by} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex h-5 items-center gap-1.5">
                <span className="font-medium">{firstName(t.by)}</span>
                <span className="text-meta text-muted-foreground">{t.when}</span>
              </div>
              {t.where ? (
                <button
                  type="button"
                  onClick={() => onGo(t.id)}
                  aria-label={words.goTo(t.gone ? words.deleted : t.text)}
                  aria-current={at === t.id || undefined}
                  className="block w-full text-left after:absolute after:inset-0 after:rounded-control"
                >
                  <span className={cn("line-clamp-4 break-words", t.gone && "text-muted-foreground")}>
                    {t.gone ? words.deleted : t.text}
                  </span>
                </button>
              ) : (
                <p className="line-clamp-4 break-words">{t.text}</p>
              )}
              <p className="mt-1 truncate text-meta text-muted-foreground">
                {[t.where ?? words.wholeCanvas, t.replies ? words.replies(t.replies, t.last ?? "") : ""]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <div className="absolute top-2 right-2 flex rounded-control bg-popover opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100">
              {onSettle && (
                <RowButton
                  label={t.settled ? words.openAgain : words.settle}
                  onClick={() => onSettle(t.id, !t.settled)}
                >
                  {t.settled ? (
                    <RotateCcw size={14} aria-hidden="true" />
                  ) : (
                    <Check size={15} aria-hidden="true" />
                  )}
                </RowButton>
              )}
              {onDelete && !t.gone && mayDelete(t.id) && (
                <RowButton label={words.delete} onClick={() => onDelete(t.id)}>
                  <Trash2 size={14} aria-hidden="true" />
                </RowButton>
              )}
            </div>
          </li>
        ))}
        {!shown.length && (
          <li className="grid justify-items-center gap-2 px-6 py-10 text-center text-muted-foreground">
            <MessageCircle size={22} strokeWidth={1.6} aria-hidden="true" />
            <p>{settled ? words.noneSettled : onPin ? words.noneOpen : words.nothingOpen}</p>
          </li>
        )}
      </ul>
      {onAdd && (
        <form
          className="border-t border-border px-2.5 pt-2.5 pb-4"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e: KeyboardEvent) => {
              if (e.key !== "Enter" || e.shiftKey) return;
              e.preventDefault();
              add();
            }}
            rows={1}
            placeholder={words.commentAll}
            aria-label={words.commentAll}
            className="block [field-sizing:content] max-h-28 min-h-9 w-full resize-none rounded-control border border-input bg-surface px-2.5 py-2 placeholder:text-muted-foreground"
          />
        </form>
      )}
    </section>
  );
}
function RowButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-6 place-items-center rounded-control text-muted-foreground transition-colors duration-fast hover:bg-muted-hover hover:text-foreground pointer-coarse:size-11"
    >
      {children}
    </button>
  );
}

export interface CommentTabsProps {
  settled: boolean;
  onPick: (settled: boolean) => void;
  open: number;
  done: number;
  className?: string;
}
/** Which comments show: the open ones, or the ones that are settled. */
export function CommentTabs({ settled, onPick, open, done, className }: CommentTabsProps) {
  const words = useWords().canvas;
  return (
    <div
      role="tablist"
      aria-label={words.whichComments}
      onKeyDown={tabKeys}
      className={cn("flex gap-1", className)}
    >
      {[false, true].map((tab) => (
        <button
          key={String(tab)}
          type="button"
          role="tab"
          aria-selected={settled === tab}
          tabIndex={settled === tab ? 0 : -1}
          onClick={() => onPick(tab)}
          className={cn(
            "reach flex h-7 items-center gap-1.5 rounded-control px-2.5 text-meta transition-colors duration-fast",
            settled === tab
              ? "bg-nav-active font-medium"
              : "text-muted-foreground hover:bg-hover hover:text-foreground",
          )}
        >
          {tab ? words.settled : words.open}
          <span className="text-muted-foreground tabular-nums">{tab ? done : open}</span>
        </button>
      ))}
    </div>
  );
}
