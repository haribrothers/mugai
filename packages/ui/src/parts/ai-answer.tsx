import {
  ChevronRight,
  Copy,
  FilePlus2,
  Gauge,
  KeyRound,
  type LucideIcon,
  PlugZap,
  RotateCcw,
  ServerCrash,
  Settings2,
  ThumbsDown,
  ThumbsUp,
  WifiOff,
} from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { withoutCites } from "#lib/markdown";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { AiText } from "./ai-text";
import { IconButton } from "./icon-button";
import { ItemMark, type MarkedItem } from "./item-mark";

export interface AiQuestionProps {
  text: string;
  /** The words of the block it is about, quoted above it. */
  block?: string;
  /** The names of the things it is about. */
  about?: readonly string[];
}
/** What somebody asked. */
export function AiQuestion({ text, block, about }: AiQuestionProps) {
  const words = useWords().ai;
  return (
    <div className="max-w-full min-w-0 justify-self-end pl-10">
      <div className="w-fit max-w-full justify-self-end rounded-overlay bg-muted px-3.5 py-2 break-words whitespace-pre-wrap">
        {block && (
          <pre className="mb-1.5 max-h-24 overflow-hidden rounded-control bg-code px-2 py-1.5 font-mono text-tiny leading-snug">
            {block.trim()}
          </pre>
        )}
        {text}
      </div>
      {about && about.length > 0 && (
        <p className="mt-1 truncate text-right text-meta text-muted-foreground">
          {words.about(about.join(", "))}
        </p>
      )}
    </div>
  );
}

/** Something an answer was made from. */
export interface AiSource {
  id: string;
  name: string;
  item: MarkedItem;
}
export interface AiAnswerProps {
  /** Markdown. [1] in it points to the first of `sources`. */
  text: string;
  /** Left out once the answer is finished. */
  state?: "busy" | "stopped";
  /** Where it looked, one sentence each. While it is busy, the last one is what it does now. */
  steps?: readonly string[];
  /** In the order of their numbers. One that is gone is null, so that the others keep theirs. */
  sources?: readonly (AiSource | null)[];
  /** What it wants to change: a ChangeCard for each. */
  changes?: ReactNode;
  /** Why there is no answer. */
  trouble?: ReactNode;
  /** 1 for a good answer, -1 for a bad one. */
  rated?: 1 | -1;
  /** Which model answered and what it cost, or that it is a sample. */
  by?: string;
  /** The last answer always shows its buttons, and can be asked again. */
  last?: boolean;
  /** On a page of its own: larger words. */
  wide?: boolean;
  onOpen: (id: string) => void;
  /** Gets the words without the numbers. Left out, the browser copies them. */
  onCopy?: (text: string) => void;
  onSave?: () => void;
  onRetry?: () => void;
  /** Runs with nothing when a rating is taken back. */
  onRate?: (rate?: 1 | -1) => void;
}
/** What AI answered, with the places it looked and a numbered source after each fact. */
export function AiAnswer(props: AiAnswerProps) {
  const { text, state, steps = [], sources = [], changes, trouble, by, last, wide, onOpen } = props;
  const words = useWords().ai;
  const busy = state === "busy";
  const copy = () => {
    const plain = withoutCites(text);
    if (props.onCopy) props.onCopy(plain);
    else void navigator.clipboard?.writeText(plain);
  };
  const rate = (as: 1 | -1) => props.onRate?.(props.rated === as ? undefined : as);
  return (
    <article aria-label={words.answer} className={cn("group/row grid min-w-0 gap-3", wide && "text-body")}>
      <Steps steps={steps} waiting={busy && !text} />
      {text && (
        <AiText
          text={text}
          busy={busy}
          cite={(n) => <Cite n={n} source={sources[n - 1]} onOpen={onOpen} />}
        />
      )}
      {trouble}
      {state === "stopped" && <p className="text-meta text-muted-foreground">{words.stopped}</p>}
      {changes}
      {!busy && sources.some(Boolean) && (
        <ul aria-label={words.sources} className="flex flex-wrap gap-1.5">
          {sources.map(
            (source, n) =>
              source && (
                <li key={source.id} className="max-w-56 min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpen(source.id)}
                    className="flex h-7 w-full items-center gap-1.5 rounded-control border border-border bg-surface pr-2 pl-1.5 text-meta hover:border-input-hover pointer-coarse:h-touch-min"
                  >
                    <span className="text-muted-foreground tabular-nums">{n + 1}</span>
                    <ItemMark item={source.item} size={14} />
                    <span className="truncate">{source.name}</span>
                  </button>
                </li>
              ),
          )}
        </ul>
      )}
      {!busy && !trouble && (
        <div
          className={cn(
            "-ml-1.5 flex items-center text-muted-foreground transition-opacity duration-fast",
            !last &&
              "opacity-0 group-hover/row:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100",
          )}
        >
          {text && (
            <IconButton label={words.copy} side="top" onClick={copy}>
              <Copy size={14} aria-hidden="true" />
            </IconButton>
          )}
          {text && props.onSave && (
            <IconButton label={words.save} side="top" onClick={props.onSave}>
              <FilePlus2 size={14} aria-hidden="true" />
            </IconButton>
          )}
          {last && props.onRetry && (
            <IconButton label={words.again} side="top" onClick={props.onRetry}>
              <RotateCcw size={14} aria-hidden="true" />
            </IconButton>
          )}
          {text && props.onRate && (
            <>
              <IconButton label={words.good} side="top" active={props.rated === 1} onClick={() => rate(1)}>
                <ThumbsUp size={14} aria-hidden="true" />
              </IconButton>
              <IconButton label={words.bad} side="top" active={props.rated === -1} onClick={() => rate(-1)}>
                <ThumbsDown size={14} aria-hidden="true" />
              </IconButton>
            </>
          )}
          {by && <span className="ml-auto text-tiny">{by}</span>}
        </div>
      )}
    </article>
  );
}

/** Where it looked: one line that opens to a list. Before the first word, what it does now. */
function Steps({ steps, waiting }: { steps: readonly string[]; waiting: boolean }) {
  const words = useWords().ai;
  const [open, setOpen] = useState(false);
  const id = useId();
  if (waiting)
    return (
      <p role="status" className="flex items-center gap-2 text-meta text-muted-foreground">
        <span className="breathe shrink-0 text-accent" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="truncate">{steps.at(-1) ?? words.thinking}</span>
      </p>
    );
  if (!steps.length) return null;
  if (steps.length === 1) return <p className="pl-1 text-meta leading-6 text-muted-foreground">{steps[0]}</p>;
  return (
    <div className="text-meta text-muted-foreground">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
        className="reach -ml-1 flex h-6 items-center gap-1 rounded-control px-1 hover:bg-hover hover:text-foreground"
      >
        <ChevronRight
          size={12}
          aria-hidden="true"
          className={cn("transition-transform duration-fast", open && "rotate-90")}
        />
        {words.looked(steps.length)}
      </button>
      {open && (
        <ul id={id} className="mt-1 ml-1.5 grid gap-1 border-l border-border pl-3.5">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A small number that leads to where a fact was found. */
function Cite({
  n,
  source,
  onOpen,
}: {
  n: number;
  source: AiSource | null | undefined;
  onOpen: (id: string) => void;
}) {
  const words = useWords().ai;
  if (!source) return null;
  return (
    <button
      type="button"
      onClick={() => onOpen(source.id)}
      title={source.name}
      aria-label={words.source(n, source.name)}
      className="mx-px inline-grid h-[15px] min-w-[15px] -translate-y-px place-items-center rounded-mark bg-accent-subtle px-1 align-baseline text-tiny leading-none font-medium text-accent-text tabular-nums hover:bg-accent hover:text-accent-foreground"
    >
      {n}
    </button>
  );
}

/** Why no answer came. Only the first and `key` are faults; the others are calm, since nothing is broken. */
export type AiTroubleKind = "failed" | "key" | "limit" | "offline" | "down";
const troubles: Record<AiTroubleKind, LucideIcon> = {
  failed: PlugZap,
  key: KeyRound,
  limit: Gauge,
  offline: WifiOff,
  down: ServerCrash,
};
export interface AiTroubleProps {
  kind: AiTroubleKind;
  /** What happened and what to do about it, in a sentence or two. */
  note: ReactNode;
  /** For `limit`: what was used of what may be used, as it is read. */
  spent?: { used: string; limit: string };
  onRetry?: () => void;
  onSettings?: () => void;
  /** Other ways on, before these two: "Raise it to $30". */
  children?: ReactNode;
}
/** Stands in the place of an answer that didn't come. */
export function AiTrouble({ kind, note, spent, onRetry, onSettings, children }: AiTroubleProps) {
  const words = useWords().ai;
  const Icon = troubles[kind];
  const title = words.trouble[kind];
  return (
    <section
      role="alert"
      aria-label={title}
      className="mg-rise rounded-card border border-border bg-surface p-4 text-ui"
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full",
            kind === "failed" || kind === "key"
              ? "bg-danger-subtle text-danger-text"
              : "bg-marigold-subtle text-marigold-text",
          )}
        >
          <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h4 className="font-semibold">{title}</h4>
          <p className="mt-0.5 text-pretty text-muted-foreground">{note}</p>
          {spent && (
            <div className="mt-3">
              <span className="block h-2 rounded-full bg-marigold" aria-hidden="true" />
              <p className="mt-1.5 flex justify-between text-meta text-muted-foreground tabular-nums">
                <span>{words.used(spent.used)}</span>
                <span>{words.limit(spent.limit)}</span>
              </p>
            </div>
          )}
          {(children || onRetry || onSettings) && (
            <div className="mt-3.5 flex flex-wrap gap-2">
              {children}
              {onRetry && (
                <Button size="sm" variant="secondary" startIcon={<RotateCcw size={14} />} onClick={onRetry}>
                  {words.again}
                </Button>
              )}
              {onSettings && (
                <Button size="sm" variant="ghost" startIcon={<Settings2 size={14} />} onClick={onSettings}>
                  {words.settings}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
