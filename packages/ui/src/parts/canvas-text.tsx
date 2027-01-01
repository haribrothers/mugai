import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import type { CanvasColor, TextRun, TextStyles } from "#lib/canvas";
import { cn } from "#lib/utils";

type Tone = (ink: CanvasColor) => string;
/** Where words stand decides their colours: on the ground of the canvas they take the line's, on paper and shapes the ink's. */
export const inkOnCanvas: Tone = (ink) => `var(--cv-${ink}-line)`;
export const inkOnPaper: Tone = (ink) =>
  `color-mix(in oklab, var(--cv-${ink}-line) var(--lift), var(--cv-${ink}-ink))`;

const faces = { hand: "var(--font-hand)", plain: "var(--font-sans)" };
const lines = (x: TextStyles) =>
  [x.underline && "underline", x.strike && "line-through"].filter(Boolean).join(" ") || undefined;
const spelled = (runs: TextRun[][]) => runs.map((line) => line.map((r) => r.text).join("")).join("\n");

export interface WordsProps {
  value: string;
  placeholder?: string;
  /** Names the field for a screen reader. */
  label: string;
  writing?: boolean;
  onWriting?: (on: boolean) => void;
  onChange?: (value: string) => void;
  /** Enter ends the writing instead of starting a line. */
  single?: boolean;
  /** Called first with every key. True means that it was used. */
  onKey?: (key: { name: string; back: boolean }) => boolean;
  className?: string;
  style?: CSSProperties;
  /** The words as they look when nobody writes. */
  children?: ReactNode;
}
/** Words in a thing on the canvas. While somebody writes, a field with the same look takes their place. */
export function Words({
  value,
  placeholder,
  label,
  writing,
  onWriting,
  onChange,
  single,
  onKey,
  className,
  style,
  children,
}: WordsProps) {
  const field = useRef<HTMLTextAreaElement>(null);
  const on = !!writing && !!onChange;
  useEffect(() => {
    if (!on) return;
    field.current?.focus({ preventScroll: true });
    field.current?.select();
  }, [on]);
  return (
    <div className={cn("relative break-words whitespace-pre-wrap", className)} style={style}>
      <div className={cn(on && "invisible")} aria-hidden={on || undefined}>
        {value ? (children ?? value) : <span className="block text-ui opacity-75">{placeholder}</span>}
        {on && (value.endsWith("\n") || !value) && "\u200b"}
      </div>
      {on && (
        <textarea
          ref={field}
          value={value}
          aria-label={label}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => onWriting?.(false)}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            e.stopPropagation();
            const done = e.key === "Escape" || (e.key === "Enter" && (single || e.metaKey || e.ctrlKey));
            if (onKey?.({ name: e.key, back: e.shiftKey })) e.preventDefault();
            else if (done) {
              e.preventDefault();
              onWriting?.(false);
            }
          }}
          className="absolute inset-0 size-full resize-none overflow-hidden bg-transparent p-0 [font:inherit] [letter-spacing:inherit] [text-align:inherit] outline-none focus-visible:outline-none"
        />
      )}
    </div>
  );
}

export interface CanvasTextProps extends Omit<WordsProps, "children" | "single" | "onKey"> {
  look: TextStyles;
  /** The size when nobody has picked one. */
  auto: number;
  hand: boolean;
  /** The colour of the words when nobody has picked one. */
  base: string;
  tone: Tone;
}
/** Words in which any part can have its own look. */
export function CanvasText({ look, auto, hand, base, tone, className, style, ...words }: CanvasTextProps) {
  const runs = look.runs && spelled(look.runs) === words.value ? look.runs : null;
  const ink = look.ink && look.ink !== "ink" ? tone(look.ink) : base;
  return (
    <Words
      {...words}
      className={cn(hand && "font-hand", look.italic && "italic", className)}
      style={{
        color: ink,
        fontSize: look.size ?? auto,
        fontWeight: look.bold ? "var(--bold, 700)" : undefined,
        textDecorationLine: lines(look),
        textAlign: look.align,
        ...style,
      }}
    >
      {runs?.map((line, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a line has nothing else to be known by
        <div key={i}>
          {line.length
            ? line.map((run, k) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: neither has a run of words
                  key={k}
                  className={cn(run.italic && "italic")}
                  style={{
                    fontWeight: run.bold ? "var(--bold, 700)" : undefined,
                    textDecorationLine: lines(run),
                    fontSize: run.size,
                    color: run.ink && (run.ink === "ink" ? base : tone(run.ink)),
                    fontFamily: run.face && faces[run.face],
                  }}
                >
                  {run.text}
                </span>
              ))
            : "\u200b"}
        </div>
      ))}
    </Words>
  );
}
