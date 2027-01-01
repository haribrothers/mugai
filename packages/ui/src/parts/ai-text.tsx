import { Fragment, type ReactNode, useMemo } from "react";
import { type Block, readMarkdown, type Words } from "#lib/markdown";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";

export interface AiTextProps {
  /** Markdown: headings, lists, boxes to tick, quotes, code, tables and links. */
  text: string;
  /** Draws the small number for a source. Left out: numbers are not shown. */
  cite?: (n: number) => ReactNode;
  /** A caret at the end while more is coming. */
  busy?: boolean;
  className?: string;
}
/** What a model wrote, as words. It only ever becomes words: nothing in it is run or loaded. */
export function AiText({ text, cite, busy, className }: AiTextProps) {
  const blocks = useMemo(() => readMarkdown(text), [text]);
  return (
    <div className={cn("answer grid gap-2.5 leading-relaxed break-words", busy && "is-busy", className)}>
      {blocks.map((block, n) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: blocks only ever come at the end
        <Piece key={n} block={block} cite={cite} />
      ))}
    </div>
  );
}

function Line({ words, cite }: { words: readonly Words[]; cite: AiTextProps["cite"] }) {
  return words.map((w, n) => {
    const key = `${n}${w.text}`;
    if (w.cite) return <Fragment key={key}>{cite?.(w.cite)}</Fragment>;
    if (w.as === "code")
      return (
        <code key={key} className="rounded-mark bg-code px-1 py-px font-mono text-[0.9em]">
          {w.text}
        </code>
      );
    if (w.as === "strong")
      return (
        <strong key={key} className="font-semibold">
          {w.text}
        </strong>
      );
    if (w.as === "em") return <em key={key}>{w.text}</em>;
    if (w.href)
      return (
        <a
          key={key}
          href={w.href}
          target="_blank"
          rel="noreferrer noopener"
          className="rounded-tick text-accent-text underline underline-offset-2"
        >
          {w.text}
        </a>
      );
    return <Fragment key={key}>{w.text}</Fragment>;
  });
}

function Piece({ block, cite }: { block: Block; cite: AiTextProps["cite"] }) {
  const words = useWords().ai;
  const line = (w: readonly Words[]) => <Line words={w} cite={cite} />;
  switch (block.kind) {
    case "head":
      return <h4 className="mt-1 font-semibold">{line(block.words)}</h4>;
    case "quote":
      return (
        <blockquote className="rounded-control bg-muted px-3 py-2 text-muted-foreground">
          {line(block.words)}
        </blockquote>
      );
    case "list": {
      const items = block.items.map((item, n) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: lines only ever come at the end
        <li key={n}>{line(item)}</li>
      ));
      return block.ordered ? (
        <ol className="grid list-decimal gap-1 pl-5 marker:text-muted-foreground marker:tabular-nums">
          {items}
        </ol>
      ) : (
        <ul className="grid list-disc gap-1 pl-4.5 marker:text-faint-foreground">{items}</ul>
      );
    }
    case "tasks":
      return (
        <ul className="grid gap-1">
          {block.items.map((item, n) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: lines only ever come at the end
            <li key={n} className="flex gap-2">
              <span
                role="img"
                aria-label={item.done ? words.done : words.open}
                className={cn(
                  "mt-[0.35em] size-3 shrink-0 rounded-mark border",
                  item.done ? "border-accent bg-accent" : "border-input-hover",
                )}
              />
              <span className={cn(item.done && "text-muted-foreground line-through")}>
                {line(item.words)}
              </span>
            </li>
          ))}
        </ul>
      );
    case "code":
      return (
        <pre
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a line that is too long scrolls sideways, and the keyboard has to reach it
          tabIndex={0}
          role="group"
          aria-label={words.code}
          className="overflow-x-auto rounded-control bg-code px-3 py-2.5 font-mono text-meta leading-relaxed"
        >
          {block.text}
        </pre>
      );
    case "table": {
      const [head = [], ...rows] = block.rows;
      return (
        <section
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a wide table scrolls sideways, and the keyboard has to reach it
          tabIndex={0}
          aria-label={words.table}
          className="overflow-x-auto rounded-control border border-border"
        >
          <table className="w-full text-left text-meta">
            <thead>
              <tr className="border-b border-border">
                {head.map((cell, n) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a cell is known by its column
                  <th key={n} className="bg-muted px-2.5 py-1.5 font-medium">
                    {line(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((cells, n) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: rows only ever come at the end
                <tr key={n} className="border-b border-border last:border-0">
                  {cells.map((cell, m) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: a cell is known by its column
                    <td key={m} className="px-2.5 py-1.5 align-top">
                      {line(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      );
    }
    case "rule":
      return <hr className="border-border" />;
    default:
      return <p>{line(block.words)}</p>;
  }
}
