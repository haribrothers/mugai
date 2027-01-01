import { type CSSProperties, useId, useMemo } from "react";
import {
  type CanvasColor,
  type CanvasShapeKind,
  shapeGroups,
  shapeOutline,
  type TextStyles,
} from "#lib/canvas";
import { type CanvasThingProps, useSketch } from "#lib/canvas-context";
import { sketchPath } from "#lib/canvas-sketch";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { CanvasText, inkOnPaper } from "./canvas-text";

/** What a canvas keeps for one shape. */
export interface CanvasShapeProps extends TextStyles {
  shape: CanvasShapeKind;
  text: string;
  /** Brings its own line and ink. */
  fill: CanvasColor;
  /** The outline, in px. Default: 2. */
  weight?: 1 | 2 | 4;
  dash?: boolean;
  /** Default: middle. */
  valign?: "top" | "middle" | "bottom";
  /** Its own look. Without one it follows the canvas. */
  look?: "clean" | "sketch";
}

/** Keeps the words clear of the outline. Shares are of the width. */
const room: Partial<Record<CanvasShapeKind, string>> = {
  diamond: "20% 22%",
  triangle: "46% 22% 6%",
  triangleDown: "6% 22% 40%",
  star: "34% 26% 26%",
  heart: "18% 16% 28%",
  cylinder: "22px 10px 12px",
  speech: "8px 12px 24%",
  cloud: "22% 16% 14%",
  hexagon: "6px 20%",
  parallelogram: "6px 18%",
  trapezoid: "6px 18%",
  chevron: "6px 18%",
  arrowRight: "6px 22% 6px 8px",
  arrowLeft: "6px 8px 6px 22%",
  arrowBoth: "6px 22%",
  ellipse: "12% 14%",
  document: "6px 10px 18%",
  documents: "14% 10px 16% 8px",
  subprocess: "6px 18px",
  storage: "20px 8px 6px 20px",
  server: "6px 28px 6px 10px",
};
const places = { top: "justify-start", middle: "justify-center", bottom: "justify-end" };

/** A shape with words in it, drawn with a ruler or by hand. */
export function CanvasShape({
  shape,
  text,
  fill,
  weight = 2,
  dash,
  valign = "middle",
  look,
  w = 160,
  h = 76,
  picked,
  writing,
  onWriting,
  onChange,
  ...styles
}: CanvasShapeProps & CanvasThingProps<CanvasShapeProps>) {
  const words = useWords().canvas;
  const id = useId();
  const sketch = useSketch(look);
  const o = useMemo(() => shapeOutline(shape, w, h), [shape, w, h]);
  const drawn = useMemo(() => {
    if (!sketch) return null;
    const { line, hatch } = sketchPath(id, o.d, { fill: fill !== "none" && fill !== "paper" && !o.open });
    return { lines: [...line, ...(o.inner ? sketchPath(`${id}i`, o.inner).line : [])], hatch };
  }, [sketch, id, o, fill]);
  const line = `var(--cv-${fill}-line)`;
  const empty = fill === "none" || o.open;
  const dashes = dash ? `${weight * 3.5} ${weight * 3}` : undefined;
  // A person's name stands under the figure, on the ground of the canvas.
  const below = shape === "actor";
  const turned = fill === "ink" && !below;
  const paint =
    drawn && fill !== "paper"
      ? `color-mix(in oklab, var(--cv-${fill}) ${fill === "ink" ? 92 : 55}%, var(--canvas-ground))`
      : `var(--cv-${fill})`;
  const base = below ? "var(--foreground)" : `var(--cv-${fill}-ink)`;
  return (
    <div className="relative" data-drawn={sketch ? "sketch" : "clean"} style={{ width: w, height: h }}>
      <svg
        className={cn("absolute inset-0 overflow-visible", picked && "cv-shape-on")}
        width={w}
        height={h}
        aria-hidden="true"
      >
        <path
          d={o.d}
          fill={empty ? "transparent" : paint}
          {...(drawn
            ? {}
            : {
                stroke: line,
                strokeWidth: weight,
                strokeDasharray: dashes,
                strokeLinejoin: "round" as const,
                strokeLinecap: "round" as const,
              })}
        />
        {drawn?.hatch.map((d) => (
          <path key={d} d={d} fill="none" stroke={line} strokeWidth={1.2} opacity={0.38} />
        ))}
        {drawn?.lines.map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            stroke={line}
            strokeWidth={weight * 0.8}
            strokeLinecap="round"
            strokeDasharray={dashes}
          />
        ))}
        {!drawn && o.inner && (
          <path d={o.inner} fill="none" stroke={line} strokeWidth={weight * 0.75} strokeLinecap="round" />
        )}
      </svg>
      <div
        className={cn(
          "absolute flex flex-col",
          below ? "inset-x-[-40px] top-full pt-1.5" : ["inset-0", places[valign]],
        )}
        style={{ color: base, padding: below ? undefined : (room[shape] ?? "6px 12px") }}
      >
        {/* Light words bring the dark along, so they can be read where they are wider than their shape. */}
        <div style={{ background: turned ? paint : undefined }}>
          <div data-inks={turned ? "flip" : undefined} style={{ "--bold": 600 } as CSSProperties}>
            <CanvasText
              value={text}
              look={{ ...styles, align: styles.align ?? "center" }}
              auto={15}
              hand={sketch}
              // The plain ink is set outside data-inks, which turns the names of the inks over.
              base="inherit"
              tone={inkOnPaper}
              label={words.shapeText}
              writing={writing}
              onWriting={onWriting}
              onChange={onChange && ((value) => onChange({ text: value }))}
              className="leading-[1.25]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** The outline of a shape as an icon. */
export function ShapeGlyph({ kind, size = 24 }: { kind: CanvasShapeKind; size?: number }) {
  const o = shapeOutline(kind, 26, 20);
  return (
    <svg width={size} height={size} viewBox="-3 -6 32 32" aria-hidden="true">
      <path
        d={`${o.d}${o.inner ?? ""}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
    </svg>
  );
}
export interface ShapeGridProps {
  value?: CanvasShapeKind;
  onPick: (kind: CanvasShapeKind) => void;
}
/** Every shape there is, in groups, to pick one from. */
export function ShapeGrid({ value, onPick }: ShapeGridProps) {
  const words = useWords().canvas;
  return shapeGroups.map((group) => (
    <div key={group.id} role="group" aria-label={words.shapeGroups[group.id]} className="mb-2 last:mb-0">
      <div className="mb-1 text-tiny text-muted-foreground" aria-hidden="true">
        {words.shapeGroups[group.id]}
      </div>
      <div className="grid grid-cols-6 gap-0.5">
        {group.kinds.map((kind) => (
          <button
            key={kind}
            type="button"
            aria-label={words.shapes[kind]}
            title={words.shapes[kind]}
            aria-pressed={kind === value}
            onClick={() => onPick(kind)}
            className={cn(
              "grid h-9 place-items-center rounded-control text-muted-foreground transition-colors duration-fast hover:bg-hover hover:text-foreground",
              kind === value &&
                "bg-accent-subtle text-accent-text hover:bg-accent-subtle hover:text-accent-text",
            )}
          >
            <ShapeGlyph kind={kind} />
          </button>
        ))}
      </div>
    </div>
  ));
}
