import { type ClipboardEvent, type KeyboardEvent, useLayoutEffect, useRef } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import type { PadWordsMoves } from "./pad-words";

const ticked = (line: string) => /^\[x\]/i.test(line);
const wordsIn = (line: string) => line.replace(/^\[[ x]\]\s?/i, "");
const row = (on: boolean, words: string) => `[${on ? "x" : " "}] ${words}`;
/** A line from somewhere else: a dash, a number or a box in front of it goes. */
const taken = (line: string) => {
  const on = /^\s*(?:[-*]\s+)?\[x\]/i.test(line);
  return row(on, line.replace(/^\s*(?:(?:[-*•]|\d+[.)])\s+)?(?:\[[ x]\]\s?)?/i, ""));
};

export interface PadChecksProps extends PadWordsMoves {
  /** Each line as `[x] words` or `[ ] words`, so that it can turn into words and back. */
  text: string;
  onText: (text: string) => void;
  still?: boolean;
}
/** Lines with a box to tick. */
export function PadChecks({ text, onText, still, onLeave, onErase, onNext }: PadChecksProps) {
  const words = useWords().pad;
  const lines = text.replace(/\n$/, "").split("\n");
  const whole = useRef<HTMLUListElement>(null);
  const next = useRef<readonly [line: number, at: number] | null>(null);
  const place = (k: number, at: number) => {
    const field = whole.current?.querySelectorAll<HTMLInputElement>("input[type=text]")[k];
    field?.focus();
    field?.setSelectionRange(at, at);
  };
  useLayoutEffect(() => {
    if (next.current) place(...next.current);
    next.current = null;
  });
  const put = (list: readonly string[], go?: readonly [number, number]) => {
    if (go) next.current = go;
    onText(`${list.join("\n")}\n`);
  };
  const swap = (k: number, ...by: string[]) => [...lines.slice(0, k), ...by, ...lines.slice(k + 1)];

  const keys = (e: KeyboardEvent<HTMLInputElement>, k: number) => {
    if (e.nativeEvent.isComposing) return;
    const from = e.currentTarget.selectionStart ?? 0;
    const to = e.currentTarget.selectionEnd ?? from;
    const line = lines[k] ?? "";
    const says = wordsIn(line);
    const above = lines[k - 1];
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      if (onNext?.()) e.preventDefault();
    } else if (e.key === "Enter") {
      e.preventDefault();
      put(swap(k, row(ticked(line), says.slice(0, from)), row(false, says.slice(to))), [k + 1, 0]);
    } else if (e.key === "Backspace" && to === 0) {
      if (above !== undefined) {
        e.preventDefault();
        const over = wordsIn(above);
        const joined = row(ticked(above), over + says);
        put([...lines.slice(0, k - 1), joined, ...lines.slice(k + 1)], [k - 1, over.length]);
      } else if (lines.length === 1 && !says && onErase?.()) e.preventDefault();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (k) place(k - 1, from);
      else onLeave?.(-1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (k < lines.length - 1) place(k + 1, from);
      else onLeave?.(1);
    }
  };
  const paste = (e: ClipboardEvent<HTMLInputElement>, k: number) => {
    const came = e.clipboardData
      .getData("text/plain")
      .split(/\r\n?|\n/)
      .filter((line) => line.trim())
      .map(taken);
    const [first, last] = [came[0], came.at(-1)];
    if (came.length < 2 || !first || !last) return;
    e.preventDefault();
    const from = e.currentTarget.selectionStart ?? 0;
    const to = e.currentTarget.selectionEnd ?? from;
    const line = lines[k] ?? "";
    const says = wordsIn(line);
    came[0] = row(ticked(line) || ticked(first), says.slice(0, from) + wordsIn(first));
    came[came.length - 1] = last + says.slice(to);
    put(swap(k, ...came), [k + came.length - 1, wordsIn(last).length]);
  };

  return (
    <div className="px-3 pt-1 pb-2 text-body">
      <p className="mb-1 px-2 text-meta text-muted-foreground tabular-nums">
        {words.ticked(lines.filter(ticked).length, lines.length)}
      </p>
      <ul ref={whole}>
        {lines.map((line, k) => {
          const on = ticked(line);
          const says = wordsIn(line);
          return (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: a line is its place in the list
              key={k}
              className={cn(
                "flex min-h-8 items-center gap-3 rounded-control px-2 pointer-coarse:min-h-touch-min",
                !still && "hover:bg-hover",
              )}
            >
              <input
                type="checkbox"
                checked={on}
                disabled={still}
                aria-label={says || words.line(k + 1)}
                onChange={() => put(swap(k, row(!on, says)))}
                className="size-4.5 shrink-0 accent-(--accent)"
              />
              {still ? (
                <span className={cn("min-w-0 flex-1", on && "text-muted-foreground line-through")}>
                  {says}
                </span>
              ) : (
                <input
                  type="text"
                  value={says}
                  aria-label={words.line(k + 1)}
                  placeholder={words.addLine}
                  onChange={(e) => put(swap(k, row(on, e.target.value)))}
                  onKeyDown={(e) => keys(e, k)}
                  onPaste={(e) => paste(e, k)}
                  className={cn(
                    "min-w-0 flex-1 bg-transparent outline-none placeholder:text-placeholder focus-visible:outline-none",
                    on && "text-muted-foreground line-through",
                  )}
                />
              )}
            </li>
          );
        })}
      </ul>
      {!still && (
        <button
          type="button"
          onClick={() => put([...lines, row(false, "")], [lines.length, 0])}
          className="h-8 rounded-control px-2 text-muted-foreground hover:text-foreground"
        >
          {words.addLine}
        </button>
      )}
    </div>
  );
}
