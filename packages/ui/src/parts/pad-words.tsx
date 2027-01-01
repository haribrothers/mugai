import {
  type ChangeEvent,
  type ClipboardEvent,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";

/** What a stretch of a line is. It decides the colour. */
export type PadInk =
  "label" | "name" | "note" | "op" | "word" | "head" | "keyword" | "string" | "number" | "gone";
/** From one letter of a line up to another. Marks stand in order and don't overlap. */
export type PadMark = readonly [from: number, to: number, ink: PadInk];
/** What can be finished for somebody who types: the words, and what they are. */
export interface PadOffer {
  label: string;
  detail: string;
}

/** What a block of words asks of the scratchpad around it. Each says whether it did something. */
export interface PadWordsMoves {
  /** Up from the first line, down from the last. */
  onLeave?: (way: -1 | 1) => boolean;
  /** Backspace at the very start. */
  onErase?: () => boolean;
  /** Command-Enter. */
  onNext?: () => boolean;
}
export interface PadWordsProps extends PadWordsMoves {
  mode: "text" | "code" | "calc";
  text: string;
  onText: (text: string) => void;
  label: string;
  /** What stands in it while it is empty. */
  hint?: string;
  /** The colours, by line. */
  marks?: readonly (readonly PadMark[])[];
  /** Long lines of code go on below. Words and sums always do. */
  wrap?: boolean;
  /** It can be read and not changed. */
  still?: boolean;
  /** Takes a paste over by returning true. */
  onPaste?: (text: string, from: number, to: number) => boolean;
  /** Offered after two letters. */
  offers?: readonly PadOffer[];
  /** The line the typing is on, or -1 when it has left. */
  onLine?: (line: number) => void;
  /** Something at the right of a line, and the room it takes there, in px. */
  side?: (line: number) => ReactNode;
  room?: number;
  /** Lines that count as a total. */
  strong?: (line: number) => boolean;
}

function Inked({ line, marks = [] }: { line: string; marks?: readonly PadMark[] }) {
  // A line without a letter is still as tall as one.
  if (!line) return "\u200b";
  const out: ReactNode[] = [];
  let at = 0;
  for (const [from, to, ink] of marks) {
    if (from >= line.length || from < at) continue;
    out.push(line.slice(at, from));
    out.push(
      <span key={from} className={`mg-ink-${ink}`}>
        {line.slice(from, to)}
      </span>,
    );
    at = to;
  }
  return [...out, line.slice(at)];
}

/** The line of a place in the text, and how far along it is. */
function lineAt(text: string, at: number): { line: number; along: number } {
  const over = text.slice(0, at);
  return { line: over.split("\n").length - 1, along: at - over.lastIndexOf("\n") - 1 };
}

/** The end of the line that is typed and what can finish it. Nothing once the word is whole, so Enter still starts a new line. */
export function offersFor(before: string, offers: readonly PadOffer[]) {
  const typed = /\p{L}[\p{L}\p{N} ]*$/u.exec(before)?.[0];
  if (!typed) return null;
  const starts = (words: string) => {
    const w = words.toLowerCase();
    return offers.filter((o) => o.label.toLowerCase().startsWith(w));
  };
  if (offers.some((o) => o.label.trim().toLowerCase() === typed.trim().toLowerCase())) return null;
  const whole = starts(typed);
  const last = typed.slice(typed.lastIndexOf(" ") + 1);
  const words = whole.length ? typed : last;
  const list = whole.length ? whole : starts(last);
  return words.length < 2 || !list.length ? null : { words, list: list.slice(0, 8) };
}

/** Words that are typed, with colours. The text and the undo list are kept outside. */
export function PadWords({
  mode,
  text,
  onText,
  label,
  hint,
  marks = [],
  wrap,
  still,
  onPaste,
  onLeave,
  onErase,
  onNext,
  offers,
  onLine,
  side,
  room,
  strong,
}: PadWordsProps) {
  const words = useWords().pad;
  const field = useRef<HTMLTextAreaElement>(null);
  const list = useId();
  /** Where the typing is, or -1 while it is somewhere else. */
  const [at, setAt] = useState(-1);
  const [pick, setPick] = useState(0);
  const [closed, setClosed] = useState(true);
  const lines = text.split("\n");
  const here = at < 0 ? { line: -1, along: 0 } : lineAt(text, at);
  const before = (lines[here.line] ?? "").slice(0, here.along);
  const found = closed || at < 0 || !offers ? null : offersFor(before, offers);

  const told = useRef(onLine);
  told.current = onLine;
  useEffect(() => told.current?.(here.line), [here.line]);

  // The place after a word was finished: React puts the caret at the end when a value changes from outside.
  const caret = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (caret.current === null) return;
    field.current?.setSelectionRange(caret.current, caret.current);
    setAt(caret.current);
    caret.current = null;
  });
  const put = (next: string, place: number) => {
    caret.current = place;
    onText(next);
  };
  const finish = (offer: PadOffer) => {
    if (!found) return;
    const from = at - found.words.length;
    setClosed(true);
    put(text.slice(0, from) + offer.label + text.slice(at), from + offer.label.length);
  };

  const keys = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    const { selectionStart: from, selectionEnd: to } = e.currentTarget;
    const done = (did: boolean | undefined) => did && e.preventDefault();
    if (found) {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      const offer = found.list[pick] ?? found.list[0];
      if (step) {
        e.preventDefault();
        return setPick((pick + step + found.list.length) % found.list.length);
      }
      if ((e.key === "Enter" || e.key === "Tab") && offer && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        return finish(offer);
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        return setClosed(true);
      }
    }
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) return done(onNext?.());
    if (from !== to || e.shiftKey || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === "Backspace" && from === 0) return done(onErase?.());
    // On the first or the last line as drawn: a long line takes up several.
    const alone = (line: number) => {
      const el = e.currentTarget.parentElement?.querySelectorAll<HTMLElement>(".mg-pad-line")[line];
      const tall = el ? Number.parseFloat(getComputedStyle(el).lineHeight) : 0;
      return !el || !tall || el.offsetHeight < tall * 1.5;
    };
    const { line } = lineAt(text, from);
    if (e.key === "ArrowUp" && line === 0 && (from === 0 || alone(0))) done(onLeave?.(-1));
    if (e.key === "ArrowDown" && line === lines.length - 1 && (from === text.length || alone(line)))
      done(onLeave?.(1));
  };
  const paste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const came = e.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n");
    const { selectionStart, selectionEnd } = e.currentTarget;
    if (came && onPaste?.(came, selectionStart, selectionEnd)) e.preventDefault();
  };
  const typed = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setClosed(false);
    setPick(0);
    setAt(e.target.selectionStart);
    onText(e.target.value);
  };

  const wraps = wrap || mode !== "code";
  const style = {
    ...(room !== undefined && { "--pad-side": `${room}px` }),
    ...(mode === "code" && {
      "--pad-gutter": `calc(6px + max(20px, ${String(lines.length).length}ch + 8px))`,
    }),
  } as CSSProperties;
  return (
    <div className="mg-pad-words" data-words={mode} style={style}>
      <div className="mg-pad-sheet" data-wrap={wraps || undefined}>
        <textarea
          ref={field}
          value={text}
          onChange={typed}
          onKeyDown={keys}
          onPaste={paste}
          onSelect={(e) => setAt(e.currentTarget.selectionStart)}
          onBlur={() => setAt(-1)}
          readOnly={still}
          aria-label={label}
          placeholder={hint}
          spellCheck={mode === "text"}
          autoCapitalize={mode === "code" ? "off" : "sentences"}
          autoCorrect={mode === "text" ? "on" : "off"}
          autoComplete="off"
          aria-autocomplete={offers && "list"}
          aria-controls={found ? list : undefined}
          aria-activedescendant={found ? `${list}-${pick}` : undefined}
          className="mg-pad-field"
        />
        <div className="mg-pad-copy">
          {lines.map((line, k) => {
            const on = k === here.line;
            return (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: a line is its place in the text
                key={k}
                className="mg-pad-line"
                data-on={on || undefined}
                data-total={strong?.(k) || undefined}
              >
                <span aria-hidden="true">
                  {mode === "code" && <span className="mg-pad-number">{k + 1}</span>}
                  {text ? <Inked line={line} marks={marks[k]} /> : hint?.split("\n").map(() => "\u200b\n")}
                </span>
                {side?.(k)}
                {on && found && (
                  <div className="absolute top-full left-0 z-20 flex max-w-full pl-(--pad-start)">
                    <span className="invisible min-w-0 shrink overflow-hidden" aria-hidden="true">
                      {before.slice(0, before.length - found.words.length)}
                    </span>
                    <div
                      id={list}
                      role="listbox"
                      aria-label={words.offers}
                      data-float=""
                      className="pointer-events-auto shrink-0 rounded-control look-float p-1 text-ui font-normal"
                    >
                      {found.list.map((offer, i) => (
                        // biome-ignore lint/a11y/useFocusableInteractive: the focus stays in the text, which names the line that is on
                        // biome-ignore lint/a11y/useKeyWithClickEvents: Enter in the text takes the line that is on
                        <div
                          key={offer.label}
                          id={`${list}-${i}`}
                          role="option"
                          aria-selected={i === pick}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => finish(offer)}
                          className={cn(
                            "flex items-baseline justify-between gap-6 rounded-badge px-2 py-1",
                            i === pick ? "bg-accent-subtle" : "hover:bg-hover",
                          )}
                        >
                          {offer.label}
                          <span className="text-meta text-muted-foreground">{offer.detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
