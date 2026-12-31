import { ArrowUp, Check, MessageCircle, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn, reducedMotion } from "#lib/utils";
import { useWords } from "#lib/words";
import { Avatar } from "#ui/avatar";
import { CommentTabs } from "./canvas-comment";
import { IconButton } from "./icon-button";

export interface PageTalkMessage {
  id: string;
  /** The name of who wrote it. */
  by: string;
  /** In words, such as "5 h ago" or "2 h ago, edited". */
  when: string;
  text: string;
  /** Deleted while its answers stay: it says "This comment was deleted". */
  gone?: boolean;
  /** The person who looks wrote it, so they can change it. */
  own?: boolean;
}
/** One conversation about words of a page. */
export interface PageTalk {
  id: string;
  /** The words it is about. */
  quote: string;
  /** The first one starts it. */
  messages: PageTalkMessage[];
  settled?: { by: string; when: string };
  /** The words are no longer on the page. */
  lost?: boolean;
}
export interface PageCommentsProps {
  /** Every conversation, in the order of the page. */
  talks: PageTalk[];
  /** The one that is open. */
  at?: string | null;
  onAt: (id: string | null) => void;
  /** Words that were just marked. The field waits for the first comment, and nothing is saved yet. */
  draft?: string;
  onBegin?: (text: string) => void;
  onCancel?: () => void;
  /** The rest is left out for somebody who may only read. */
  onReply?: (id: string, text: string) => void;
  onSettle?: (id: string, settled: boolean) => void;
  onEdit?: (id: string, message: string, text: string) => void;
  onDelete?: (id: string, message: string) => void;
  /** Whether somebody may delete a comment of another person. */
  mayDeleteAll?: boolean;
  onClose: () => void;
  className?: string;
}
const firstName = (name: string) => name.split(" ")[0];

/** Everything people say about the words of a page, beside the page and in its order. */
export function PageComments({
  talks,
  at,
  onAt,
  draft,
  onBegin,
  onCancel,
  onReply,
  onSettle,
  onEdit,
  onDelete,
  mayDeleteAll,
  onClose,
  className,
}: PageCommentsProps) {
  const { page: words, canvas: shared, close } = useWords();
  const list = useRef<HTMLUListElement>(null);
  const [settled, setSettled] = useState(false);
  const [fixing, setFixing] = useState<string>();
  const open = talks.filter((t) => !t.settled);
  const done = talks.filter((t) => t.settled);
  const inDone = done.some((t) => t.id === at);
  const inOpen = open.some((t) => t.id === at);
  // A conversation that is opened from the page shows its own tab.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only another conversation changes the tab
  useEffect(() => {
    if (!at) return;
    if (inDone || inOpen) setSettled(inDone);
    list.current
      ?.querySelector(`[data-talk="${CSS.escape(at)}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
  }, [at]);
  useEffect(() => {
    if (draft !== undefined) setSettled(false);
  }, [draft]);
  const shown = settled ? done : open;
  const cancel = () => onCancel?.();
  return (
    <section
      aria-label={shared.comments}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.defaultPrevented) return;
        e.stopPropagation();
        onClose();
      }}
      className={cn("flex h-full flex-col bg-background text-ui text-foreground", className)}
    >
      <header className="flex h-11 shrink-0 items-center gap-0.5 pr-2 pl-4">
        <h2 className="flex-1 font-semibold">{shared.comments}</h2>
        <IconButton label={close} onClick={onClose}>
          <X size={15} aria-hidden="true" />
        </IconButton>
      </header>
      <CommentTabs
        settled={settled}
        onPick={setSettled}
        open={open.length}
        done={done.length}
        className="mx-3 shrink-0 pb-2"
      />
      <ul
        ref={list}
        className="ring-in min-h-0 flex-1 space-y-1.5 overflow-y-auto border-t border-border p-2.5"
      >
        {draft !== undefined && !settled && (
          <li className="mg-rise rounded-card border border-ring bg-surface p-3">
            <Quote>{draft}</Quote>
            <div className="mt-2.5">
              <Say label={words.sayHere} onSay={(text) => onBegin?.(text)} onCancel={cancel} waiting />
            </div>
            <button
              type="button"
              onClick={cancel}
              className="reach mt-2 text-meta text-muted-foreground hover:text-foreground"
            >
              {words.cancel}
            </button>
          </li>
        )}
        {shown.map((t) => {
          const on = at === t.id;
          const answers = t.messages.slice(1);
          const last = answers.at(-1);
          return (
            <li
              key={t.id}
              data-talk={t.id}
              className={cn(
                "group/talk relative rounded-card border p-3 transition-colors duration-fast",
                on ? "border-ring bg-surface" : "border-transparent hover:bg-hover",
              )}
            >
              <button
                type="button"
                aria-expanded={on}
                onClick={() => onAt(on ? null : t.id)}
                className="block w-full pr-8 text-left after:absolute after:inset-0 after:rounded-card pointer-coarse:pr-10"
              >
                <Quote>{t.quote}</Quote>
                {t.lost && <span className="mt-1 block text-tiny text-muted-foreground">{words.lost}</span>}
              </button>
              {onSettle && (
                <div className="absolute top-2 right-2 z-10 flex opacity-0 group-focus-within/talk:opacity-100 group-hover/talk:opacity-100 pointer-coarse:top-0 pointer-coarse:opacity-100">
                  <Act
                    label={t.settled ? shared.openAgain : shared.settle}
                    onClick={() => {
                      onSettle(t.id, !t.settled);
                      if (on) onAt(null);
                    }}
                  >
                    {t.settled ? <RotateCcw size={14} /> : <Check size={15} />}
                  </Act>
                </div>
              )}
              <ul className="mt-2 grid gap-2.5">
                {(on ? t.messages : t.messages.slice(0, 1)).map((m, i) => (
                  <li key={m.id} className={cn("group/say flex gap-2.5", on && "mg-fade")}>
                    <Avatar name={m.by} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex h-5 items-center gap-1.5">
                        <span className="font-medium">{firstName(m.by)}</span>
                        <span className="text-meta text-muted-foreground">{m.when}</span>
                        {!m.gone && fixing !== m.id && (
                          <span className="relative z-10 ml-auto flex opacity-0 group-focus-within/say:opacity-100 group-hover/say:opacity-100 pointer-coarse:opacity-100">
                            {onEdit && m.own && (
                              <Act label={i ? words.editAnswer : words.edit} onClick={() => setFixing(m.id)}>
                                <Pencil size={13} />
                              </Act>
                            )}
                            {onDelete && (m.own || mayDeleteAll) && (
                              <Act
                                label={i ? shared.deleteAnswer : words.delete}
                                onClick={() => onDelete(t.id, m.id)}
                              >
                                <Trash2 size={13} />
                              </Act>
                            )}
                          </span>
                        )}
                      </div>
                      {m.gone ? (
                        <p className="text-muted-foreground">{shared.deleted}</p>
                      ) : fixing === m.id ? (
                        <Fix
                          text={m.text}
                          onDone={(text) => {
                            setFixing(undefined);
                            if (text !== m.text) onEdit?.(t.id, m.id, text);
                          }}
                        />
                      ) : (
                        <p className="text-pretty break-words">{m.text}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              {!on && last && (
                <p className="mt-2 flex items-center gap-1.5 pl-[34px] text-meta text-muted-foreground">
                  <span className="flex" aria-hidden="true">
                    {[...new Set(answers.map((m) => m.by))].slice(0, 3).map((name) => (
                      <Avatar key={name} name={name} size="xs" />
                    ))}
                  </span>
                  {shared.replies(answers.length, last.when)}
                </p>
              )}
              {t.settled && (
                <p className="mt-2 pl-[34px] text-meta text-muted-foreground">
                  {words.settledBy(t.settled.by, t.settled.when)}
                </p>
              )}
              {on && !t.settled && onReply && (
                <div className="relative z-10 mt-3">
                  <Say label={shared.reply} onSay={(text) => onReply(t.id, text)} />
                </div>
              )}
            </li>
          );
        })}
        {!shown.length && (draft === undefined || settled) && (
          <li className="grid justify-items-center gap-2 px-6 py-10 text-center text-muted-foreground">
            <MessageCircle size={22} strokeWidth={1.6} aria-hidden="true" />
            <p>{settled ? shared.noneSettled : onReply ? words.noneOpen : shared.nothingOpen}</p>
          </li>
        )}
      </ul>
    </section>
  );
}
const Quote = ({ children }: { children: ReactNode }) => (
  <span className="line-clamp-2 text-meta">
    <span className="rounded-tick bg-marigold-subtle box-decoration-clone px-1 py-px text-marigold-text">
      {children}
    </span>
  </span>
);
const Act = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className="reach grid size-6 place-items-center rounded-control text-muted-foreground hover:bg-muted-hover hover:text-foreground"
  >
    {children}
  </button>
);
/** A field to say something. Enter sends, and Shift with Enter starts a line. */
function Say({
  label,
  onSay,
  onCancel,
  waiting,
}: {
  label: string;
  onSay: (text: string) => void;
  onCancel?: () => void;
  /** It has the cursor from the start. */
  waiting?: boolean;
}) {
  const words = useWords().page;
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (waiting) field.current?.focus();
  }, [waiting]);
  const send = () => {
    if (!text.trim()) return;
    onSay(text.trim());
    setText("");
  };
  return (
    <div className="flex items-end gap-1 rounded-control border border-input bg-surface py-1 pr-1 pl-2.5 has-[textarea:focus-visible]:border-ring">
      <textarea
        ref={field}
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
          if (e.key === "Escape" && onCancel) {
            e.preventDefault();
            onCancel();
          }
        }}
        placeholder={label}
        aria-label={label}
        className="[field-sizing:content] max-h-32 min-h-7 min-w-0 flex-1 resize-none bg-transparent py-1 outline-none placeholder:text-placeholder focus-visible:outline-none"
      />
      <button
        type="button"
        aria-label={words.send}
        title={words.send}
        disabled={!text.trim()}
        onClick={send}
        className="reach grid size-7 shrink-0 place-items-center rounded-control bg-primary text-primary-foreground transition-opacity disabled:opacity-35"
      >
        <ArrowUp size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
/** Changes one's own comment. Enter or leaving it keeps the words, Escape leaves them as they were. */
function Fix({ text, onDone }: { text: string; onDone: (text: string) => void }) {
  const words = useWords().page;
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    field.current?.focus();
    field.current?.setSelectionRange(text.length, text.length);
  }, [text]);
  return (
    <textarea
      ref={field}
      defaultValue={text}
      rows={2}
      aria-label={words.change}
      onBlur={(e) => onDone(e.currentTarget.value.trim() || text)}
      onKeyDown={(e) => {
        if (e.key === "Escape") e.currentTarget.value = text;
        if (e.key !== "Escape" && (e.key !== "Enter" || e.shiftKey)) return;
        e.preventDefault();
        e.currentTarget.blur();
      }}
      className="relative z-10 mt-0.5 block [field-sizing:content] max-h-40 w-full resize-none rounded-control border border-input bg-surface px-2 py-1.5"
    />
  );
}
