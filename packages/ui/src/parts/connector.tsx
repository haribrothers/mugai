import {
  ArrowLeft,
  ArrowRight,
  CornerDownRight,
  Minus,
  RotateCcw,
  Route,
  Spline,
  Trash2,
  Type,
  Zap,
} from "lucide-react";
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useId, useMemo } from "react";
import { type CanvasLook, canvasColors, shared } from "#lib/canvas";
import { useCanvasGround, useSketch } from "#lib/canvas-context";
import {
  type ConnectorProps,
  type LineEnds,
  type LinePath,
  linePath,
  type Point,
  type Side,
} from "#lib/canvas-line";
import { sketchPath } from "#lib/canvas-sketch";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import {
  BarButton,
  BarDivider,
  BarMenu,
  canvasBar,
  LookMenu,
  SizeField,
  Swatches,
  type TextResize,
} from "./canvas-bar";
import { Words } from "./canvas-text";

/** The size of a line's label. */
export const labelSize = (line: Pick<ConnectorProps, "size">, sketch: boolean) =>
  line.size ?? (sketch ? 14 : 12.5);
const labelWidth = (line: Pick<ConnectorProps, "size">) => Math.max(192, (line.size ?? 0) * 14);

function EndMark({
  kind,
  at,
  turn,
  color,
  weight,
}: {
  kind: ConnectorProps["end"];
  at: Point;
  turn: number;
  color: string;
  weight: number;
}) {
  if (kind === "dot") return <circle cx={at.x} cy={at.y} r={2.4 + weight} fill={color} />;
  if (kind !== "arrow") return null;
  return (
    <path
      d="M-9.5 -5.5L-1 0L-9.5 5.5"
      transform={`translate(${at.x} ${at.y}) rotate(${turn}) scale(${0.8 + weight * 0.14})`}
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export interface ConnectorLineProps extends ConnectorProps {
  ends: LineEnds;
  picked?: boolean;
  /** Names the line for a screen reader. With it and `onPick` the line can be picked. */
  label?: string;
  onPick?: (more: boolean) => void;
  onWriting?: (on: boolean) => void;
}
/** The line itself with the marks at its ends. */
export function ConnectorLine({
  ends,
  picked,
  label,
  onPick,
  onWriting,
  route,
  bend,
  start,
  end = "arrow",
  weight = 2,
  dash,
  ink,
  flow,
  look,
}: ConnectorLineProps) {
  const id = useId();
  const sketch = useSketch(look);
  const { d, turns } = linePath(ends, { route, bend });
  const drawn = useMemo(() => (sketch ? sketchPath(id, d, { loose: 0.8 }).line : null), [sketch, id, d]);
  const color = `var(--cv-${ink ?? "paper"}-line)`;
  const line = {
    fill: "none",
    stroke: color,
    strokeLinecap: "round" as const,
    strokeDasharray: dash ? `${weight * 3.5} ${weight * 3.2}` : undefined,
  };
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: what can be picked in it has a name of its own
    <svg
      width={1}
      height={1}
      className="pointer-events-none absolute top-0 left-0 overflow-visible"
      aria-hidden={label ? undefined : true}
    >
      {picked && (
        <path
          d={d}
          fill="none"
          stroke="var(--ring)"
          strokeWidth={weight + 7}
          opacity={0.22}
          strokeLinecap="round"
        />
      )}
      {drawn ? (
        drawn.map((x) => <path key={x} d={x} {...line} strokeWidth={weight * 0.85} />)
      ) : (
        <path d={d} {...line} strokeWidth={weight} />
      )}
      {flow && (
        <path
          d={d}
          fill="none"
          stroke="var(--marigold)"
          strokeWidth={weight + 2.5}
          strokeLinecap="round"
          strokeDasharray="0.1 23.9"
          className="cv-flow"
        />
      )}
      <EndMark kind={end} at={ends.to} turn={turns[1]} color={color} weight={weight} />
      <EndMark kind={start} at={ends.from} turn={turns[0]} color={color} weight={weight} />
      {onPick && (
        <path
          d={d}
          role="button"
          aria-label={label}
          aria-pressed={!!picked}
          tabIndex={0}
          fill="none"
          stroke="transparent"
          strokeWidth={22}
          strokeLinecap="round"
          className="cv-hit pointer-events-auto cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            onPick(e.shiftKey || e.metaKey || e.ctrlKey);
          }}
          onDoubleClick={() => onWriting?.(true)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            if (picked && e.key === "Enter" && onWriting) onWriting(true);
            else onPick(e.shiftKey);
          }}
        />
      )}
    </svg>
  );
}

export interface ConnectorLabelProps extends ConnectorProps {
  ends: LineEnds;
  writing?: boolean;
  onWriting?: (on: boolean) => void;
  onChange?: (change: Partial<ConnectorProps>) => void;
  onPick?: (more: boolean) => void;
}
/** The words on a line. They stand on the ground of the canvas, so the line stops around them. */
export function ConnectorLabel({ ends, writing, onWriting, onChange, onPick, ...line }: ConnectorLabelProps) {
  const words = useWords().canvas;
  const sketch = useSketch(line.look);
  if (!line.text && !writing) return null;
  const { middle } = linePath(ends, line);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the line under it takes the focus and the keys
    // biome-ignore lint/a11y/useKeyWithClickEvents: the line under it takes the focus and the keys
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (!writing) onPick?.(e.shiftKey || e.metaKey || e.ctrlKey);
      }}
      onDoubleClick={() => onWriting?.(true)}
      className={cn(
        "absolute top-0 left-0 w-max rounded-badge bg-canvas-ground px-1.5 py-px text-center text-foreground",
        sketch && "font-hand",
        onPick && "cursor-pointer",
        writing && "min-w-10 ring-2 ring-ring",
      )}
      style={{
        transform: `translate(-50%, -50%) translate(${middle.x}px, ${middle.y}px)`,
        fontSize: labelSize(line, sketch),
        lineHeight: 1.45,
        maxWidth: labelWidth(line),
      }}
    >
      <Words
        value={line.text ?? ""}
        single
        label={words.lineLabel}
        writing={writing}
        onWriting={onWriting}
        onChange={onChange && ((text) => onChange({ text }))}
      />
    </div>
  );
}
/** A line between two things, with its label. */
export function Connector(props: ConnectorLineProps & ConnectorLabelProps) {
  return (
    <>
      <ConnectorLine {...props} />
      <ConnectorLabel {...props} />
    </>
  );
}

const arrows: Record<string, [Point, Side]> = {
  ArrowLeft: [{ x: -1, y: 0 }, "l"],
  ArrowRight: [{ x: 1, y: 0 }, "r"],
  ArrowUp: [{ x: 0, y: -1 }, "t"],
  ArrowDown: [{ x: 0, y: 1 }, "b"],
};
/** Where a line can be bent: the middle, or each longer part of one with right angles. */
function bends(ends: LineEnds, line: ConnectorProps, path: LinePath, zoom: number) {
  if (line.route !== "elbow") {
    const long = Math.hypot(ends.from.x - ends.to.x, ends.from.y - ends.to.y) * zoom > 60;
    return long || line.bend ? [{ at: path.middle, kind: "dot" }] : [];
  }
  const { corners } = path;
  return corners.slice(1).flatMap((b, i) => {
    const a = corners[i] ?? b;
    const n = Math.hypot(a.x - b.x, a.y - b.y) * zoom;
    const outer = i === 0 || i === corners.length - 2;
    if (corners.length > 2 && n <= (outer ? 56 : 30)) return [];
    return [
      {
        at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        kind: Math.abs(a.y - b.y) <= Math.abs(a.x - b.x) ? "row" : "column",
      },
    ];
  });
}
export interface LineGripsProps {
  ends: LineEnds;
  line: ConnectorProps;
  /** Moves an end to another side of its thing. */
  onSide?: (end: "from" | "to", side: Side) => void;
  onChange: (change: Partial<ConnectorProps>) => void;
}
/** Handles on the picked line: one at each end, and one wherever it can be bent. They keep their size at every zoom. */
export function LineGrips({ ends, line, onSide, onChange }: LineGripsProps) {
  const words = useWords().canvas;
  const { zoom } = useCanvasGround();
  const path = linePath(ends, line);
  const [x, y] = line.bend ?? [0, 0];
  const pull = (by: Point) => onChange({ bend: [Math.round(x + by.x), Math.round(y + by.y)] });
  const drag = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const grip = e.currentTarget;
    const from = { x: e.clientX, y: e.clientY };
    const move = (m: globalThis.PointerEvent) =>
      pull({ x: (m.clientX - from.x) / zoom, y: (m.clientY - from.y) / zoom });
    const stop = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", stop);
      grip.removeEventListener("pointercancel", stop);
    };
    grip.setPointerCapture(e.pointerId);
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", stop);
    grip.addEventListener("pointercancel", stop);
  };
  const place = (p: Point): CSSProperties => ({
    transform: `translate(${p.x}px, ${p.y}px) scale(${1 / zoom}) translate(-50%, -50%)`,
  });
  const keys = (run: (way: Point, side: Side) => void) => (e: KeyboardEvent) => {
    const hit = arrows[e.key];
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    run(...hit);
  };
  return (
    <>
      {bends(ends, line, path, zoom).map(({ at, kind }) => (
        <button
          key={`${kind}${at.x},${at.y}`}
          type="button"
          aria-label={words.bend}
          title={words.bendHint}
          data-kind={kind}
          className="cv-grip"
          style={place(at)}
          onPointerDown={drag}
          onDoubleClick={() => onChange({ bend: undefined })}
          onKeyDown={keys((way) => pull({ x: way.x * 8, y: way.y * 8 }))}
        />
      ))}
      {(["from", "to"] as const).map((end) => (
        <button
          key={end}
          type="button"
          aria-label={end === "from" ? words.lineStart : words.lineEnd}
          title={words.sideHint}
          data-kind="end"
          className="cv-grip"
          style={place(ends[end])}
          onKeyDown={keys((_, side) => onSide?.(end, side))}
        />
      ))}
    </>
  );
}

export interface LineBarProps {
  /** The picked lines. */
  lines: ConnectorProps[];
  /** What the canvas itself is drawn like. Default: clean. */
  canvas?: CanvasLook;
  onChange: (change: Partial<ConnectorProps>) => void;
  onResize: (how: TextResize) => void;
  /** Starts writing the label. Only shows for one line. */
  onLabel: () => void;
  onRemove: () => void;
}
/** What can be done to the picked lines. One bar, however many there are. */
export function LineBar({ lines, canvas = "clean", onChange, onResize, onLabel, onRemove }: LineBarProps) {
  const words = useWords().canvas;
  const many = lines.length > 1;
  const named = lines.filter((x) => x.text);
  const weight = shared(lines.map((x) => x.weight ?? 2));
  const route = shared(lines.map((x) => x.route ?? "curve"));
  const dashed = lines.every((x) => x.dash);
  const flowing = lines.every((x) => x.flow);
  const ends = (key: "start" | "end") => {
    const now = shared(lines.map((x) => x[key] ?? (key === "end" ? "arrow" : "none")));
    return (
      <BarMenu
        label={words[key]}
        icon={
          key === "start" ? (
            <ArrowLeft size={15} aria-hidden="true" />
          ) : (
            <ArrowRight size={15} aria-hidden="true" />
          )
        }
        options={(["none", "arrow", "dot"] as const).map((id) => ({
          id,
          name: words.ends[id],
          on: now === id,
          run: () => onChange({ [key]: id }),
        }))}
      />
    );
  };
  return (
    <div data-float="" className={canvasBar} role="toolbar" aria-label={words.lines(lines.length)}>
      {many && (
        <span className="px-2 whitespace-nowrap text-muted-foreground">{words.lines(lines.length)}</span>
      )}
      <BarMenu
        label={words.path}
        icon={<Route size={15} aria-hidden="true" />}
        options={[
          ...(
            [
              ["curve", Spline],
              ["elbow", CornerDownRight],
              ["straight", Minus],
            ] as const
          ).map(([id, Icon]) => ({
            id,
            name: words.routes[id],
            icon: <Icon size={14} />,
            on: route === id,
            run: () => onChange({ route: id }),
          })),
          ...(lines.some((x) => x.bend)
            ? [
                {
                  id: "unbend",
                  name: words.unbend,
                  icon: <RotateCcw size={14} />,
                  run: () => onChange({ bend: undefined }),
                },
              ]
            : []),
        ]}
      />
      <BarMenu
        label={words.thickness}
        icon={<span className="block w-4 rounded-full bg-current" style={{ height: weight ?? 2 }} />}
        options={[
          ...([1, 2, 4] as const).map((n) => ({
            id: String(n),
            name: words.weights[n],
            on: weight === n,
            run: () => onChange({ weight: n }),
          })),
          { id: "dash", name: words.dashed, on: dashed, run: () => onChange({ dash: !dashed }) },
        ]}
      />
      {ends("start")}
      {ends("end")}
      <Swatches
        label={words.lineColour}
        kind="line"
        value={lines[0]?.ink ?? "paper"}
        list={canvasColors.filter((c) => c !== "none")}
        onPick={(ink) => onChange({ ink: ink === "paper" ? undefined : ink })}
      />
      <LookMenu
        value={shared(lines.map((x) => x.look ?? "canvas"))}
        canvas={canvas}
        onPick={(look) => onChange({ look })}
      />
      {named.length > 0 && (
        <SizeField
          value={shared(named.map((x) => labelSize(x, (x.look ?? canvas) === "sketch")))}
          onChange={onResize}
        />
      )}
      <BarButton
        label={flowing ? words.stopFlow : words.flow}
        active={flowing}
        onClick={() => onChange({ flow: !flowing })}
      >
        <Zap size={15} aria-hidden="true" />
      </BarButton>
      {!many && (
        <BarButton label={words.lineLabel} onClick={onLabel}>
          <Type size={15} aria-hidden="true" />
        </BarButton>
      )}
      <BarDivider />
      <BarButton label={words.delete} onClick={onRemove}>
        <Trash2 size={15} aria-hidden="true" />
      </BarButton>
    </div>
  );
}
