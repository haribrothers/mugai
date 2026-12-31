import {
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { CanvasLook } from "#lib/canvas";
import { CanvasGroundProvider } from "#lib/canvas-context";
import {
  type Box,
  type ConnectorProps,
  facingSides,
  type LineEnds,
  linePath,
  type Side,
  sidePoint,
} from "#lib/canvas-line";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { CanvasItem, type CanvasItemProps, iconSide } from "./canvas-item";
import { CanvasShape, type CanvasShapeProps } from "./canvas-shape";
import { ConnectorLabel, ConnectorLine, LineGrips, labelSize } from "./connector";
import { StickyNote, type StickyNoteProps } from "./sticky-note";

/** One thing on a canvas: where it stands, and what it shows. A size left out follows what is in it. */
export type CanvasThing = { id: string; x: number; y: number; w?: number; h?: number } & (
  | ({ type: "sticky" } & StickyNoteProps)
  | ({ type: "shape" } & CanvasShapeProps)
  | CanvasItemProps
  /** Anything else, drawn by whoever gives it: a comment above everything, a floor plan below it. It brings its own buttons. */
  | {
      type: "other";
      name: string;
      layer?: "under" | "over";
      draw: (now: { picked: boolean; pick: (on: boolean) => void }) => ReactNode;
    }
);
/** A line between two things. Sides left out are the two that face each other. */
export interface CanvasLine extends ConnectorProps {
  id: string;
  from: string;
  to: string;
  sides?: [Side, Side];
}
export interface CanvasBoardProps {
  /** Names the canvas for a screen reader. */
  label: string;
  things: CanvasThing[];
  lines?: CanvasLine[];
  /** How things without a look of their own are drawn. Default: clean. */
  look?: CanvasLook;
  /** The ids of the things and lines that are picked. */
  picked?: string[];
  onPick?: (ids: string[]) => void;
  /** Gets what changed in a thing or a line. Without it the canvas can only be looked at. */
  onChange?: (id: string, change: Record<string, unknown>) => void;
  onOpen?: (id: string) => void;
  onBranch?: (id: string, how: "child" | "sibling") => void;
  onIssue?: (id: string, card: string) => void;
  /** Stands over the picked things. */
  bar?: ReactNode;
  /** Where the bar stands when it belongs to a part of a thing, such as a wall of a floor plan. */
  barAt?: Box | null;
  /** Stands over the picked line, clear of its handles. */
  lineBar?: ReactNode;
  /** How far a bar keeps from what is picked. It works this out by itself. */
  gap?: number;
  /** Everything at once, or a size. Default: fit. */
  zoom?: "fit" | number;
  /** A small picture: nothing in it can be used, and it fills its room. */
  picture?: boolean;
  /** A panel stands at the right, so bars keep clear of it. */
  aside?: boolean;
  className?: string;
  /** Tools and panels over the canvas. */
  children?: ReactNode;
}

const usual: Partial<Record<CanvasThing["type"], [number, number]>> = {
  sticky: [160, 160],
  shape: [160, 76],
  icon: [104, 104],
  stamp: [44, 44],
  image: [200, 110],
  frame: [400, 300],
};
/** Things that can be pulled larger by a corner. */
const sizable = new Set(["sticky", "shape", "text", "frame", "icon", "image", "stamp", "code"]);
const writable = new Set(["sticky", "shape", "text", "frame", "icon", "mind", "code"]);
const layer = (t: CanvasThing) => (t.type === "frame" ? "under" : t.type === "other" ? t.layer : undefined);

/** What a thing is called: its words, its title or its label. */
export function thingName(thing: CanvasThing): string {
  switch (thing.type) {
    case "sticky":
    case "shape":
    case "text":
    case "mind":
    case "code":
      return thing.text;
    case "frame":
    case "kanban":
      return thing.title;
    case "icon":
      return thing.label;
    case "image":
      return thing.alt;
    case "stamp":
      return thing.emoji;
    case "item":
      return thing.item?.title ?? "";
    case "grid":
      return thing.cells[0]?.join(", ") ?? "";
    case "other":
      return thing.name;
  }
}

const together = (boxes: Box[]): Box | null => {
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return {
    x,
    y,
    w: Math.max(...boxes.map((b) => b.x + b.w)) - x,
    h: Math.max(...boxes.map((b) => b.y + b.h)) - y,
  };
};
const edge = { left: 84, top: 76, right: 32, bottom: 72 };
/** Shows everything, no larger than it is, in the middle and clear of the tools. */
function fit(all: Box | null, w: number, h: number, zoom: "fit" | number, picture?: boolean) {
  if (!all || !w || !h) return { x: 0, y: 0, zoom: 1 };
  const pad = picture ? { left: 8, top: 8, right: 8, bottom: 8 } : edge;
  const most = Math.min((w - pad.left - pad.right) / (all.w || 1), (h - pad.top - pad.bottom) / (all.h || 1));
  const z = zoom === "fit" ? clamp(most, 0.08, 1) : zoom;
  const middle = (size: number, start: number, length: number, low: number, high: number) => {
    const at = size / 2 - (start + length / 2) * z;
    if (zoom !== "fit") return at;
    const before = Math.min(start * z + at - low, 0);
    const after = Math.min(size - high - ((start + length) * z + at), 0);
    return at - before + after;
  };
  return {
    x: middle(w, all.x, all.w, pad.left, pad.right),
    y: middle(h, all.y, all.h, pad.top, pad.bottom),
    zoom: z,
  };
}

/** A bar over something on the canvas: above it, or below when there is no room. It keeps inside the canvas and clear of the tools. */
function Over({
  at,
  top,
  bottom,
  gap,
  room,
  aside,
  children,
}: {
  at: number;
  top: number;
  bottom: number;
  gap: number;
  room: { w: number; h: number };
  aside?: boolean;
  children: ReactNode;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 42 });
  useLayoutEffect(() => {
    const w = bar.current?.offsetWidth ?? 0;
    const h = bar.current?.offsetHeight ?? 0;
    if (w !== size.w || h !== size.h) setSize({ w, h });
  });
  // A font that arrives, or words typed in a field, change the bar without a new drawing.
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([entry]) => {
      const el = entry?.target as HTMLElement;
      setSize((was) =>
        was.w === el.offsetWidth && was.h === el.offsetHeight
          ? was
          : { w: el.offsetWidth, h: el.offsetHeight },
      );
    });
    if (bar.current) watch.observe(bar.current);
    return () => watch.disconnect();
  }, []);
  const small = room.w < 700;
  const low = small ? 8 : 66;
  const x = clamp(at - size.w / 2, low, Math.max(low, room.w - (small ? 8 : aside ? 344 : 12) - size.w));
  const above = top - gap - size.h;
  const below = above < 56 && bottom + 16 + size.h < room.h - 58;
  const y = small
    ? room.h - 12 - size.h
    : clamp(below ? bottom + 16 : above, 56, Math.max(56, room.h - 58 - size.h));
  return (
    <div
      ref={bar}
      className="no-bar absolute top-0 left-0 z-20 w-max overflow-x-auto rounded-overlay"
      style={{
        transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)`,
        maxWidth: small ? room.w - 16 : undefined,
        overflow: small ? undefined : "visible",
      }}
    >
      {children}
    </div>
  );
}

function useSizes(root: RefObject<HTMLDivElement | null>) {
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const [sizes, setSizes] = useState<Record<string, [number, number]>>({});
  const read = () => {
    const el = root.current;
    if (!el) return;
    if (el.clientWidth !== room.w || el.clientHeight !== room.h)
      setRoom({ w: el.clientWidth, h: el.clientHeight });
    const next: Record<string, [number, number]> = {};
    for (const thing of el.querySelectorAll<HTMLElement>("[data-thing]"))
      if (thing.closest("[data-canvas]") === el)
        next[thing.dataset.thing ?? ""] = [thing.offsetWidth, thing.offsetHeight];
    const ids = Object.keys(next);
    const same =
      ids.length === Object.keys(sizes).length && ids.every((id) => String(sizes[id]) === String(next[id]));
    if (!same) setSizes(next);
  };
  const latest = useRef(read);
  latest.current = read;
  useLayoutEffect(read);
  // Words change their size when a font arrives, without a new drawing.
  useLayoutEffect(() => {
    const watch = new ResizeObserver(() => latest.current());
    if (root.current) {
      watch.observe(root.current);
      for (const thing of root.current.querySelectorAll("[data-thing]")) watch.observe(thing);
    }
    return () => watch.disconnect();
  }, [root]);
  return { room, sizes };
}

/** A canvas, drawn from plain data: things, the lines between them, and a bar over what is picked. It shows everything at once and doesn't move by itself. */
export function CanvasBoard({
  label,
  things,
  lines = [],
  look = "clean",
  picked = [],
  onPick,
  onChange,
  onOpen,
  onBranch,
  onIssue,
  bar,
  barAt,
  lineBar,
  gap,
  zoom = "fit",
  picture,
  aside,
  className,
  children,
}: CanvasBoardProps) {
  const words = useWords().canvas;
  const dots = useId();
  const root = useRef<HTMLDivElement>(null);
  const [writing, setWriting] = useState<string | null>(null);
  const { room, sizes } = useSizes(root);
  const boxes = new Map(
    things.map((t): [string, Box] => {
      const [w, h] = sizes[t.id] ?? usual[t.type] ?? [0, 0];
      return [t.id, { x: t.x, y: t.y, w, h }];
    }),
  );
  const view = fit(together([...boxes.values()]), room.w, room.h, zoom, picture);
  const byId = new Map(things.map((t) => [t.id, t]));
  /** Where a line holds on. The points of an icon are beside its picture, not around its label. */
  const hold = (id: string, side: Side) => {
    const thing = byId.get(id);
    let box = boxes.get(id) ?? { x: 0, y: 0, w: 0, h: 0 };
    if (thing?.type === "icon" && (side === "l" || side === "r")) {
      const wide = iconSide(box.w, thing.bare) + 10;
      box = { x: box.x + (box.w - wide) / 2, y: box.y + 6, w: wide, h: wide - 10 };
    }
    const p = sidePoint(box, side);
    const out = 5.5;
    return { x: p.x + { l: -out, r: out, t: 0, b: 0 }[side], y: p.y + { l: 0, r: 0, t: -out, b: out }[side] };
  };
  const joined = lines
    .filter((l) => byId.has(l.from) && byId.has(l.to))
    .map(({ id, from, to, sides, ...line }) => {
      const a = boxes.get(from);
      const b = boxes.get(to);
      const [leaves, arrives] = sides ?? (a && b ? facingSides(a, b) : ["r", "l"]);
      const ends: LineEnds = { from: hold(from, leaves), to: hold(to, arrives), leaves, arrives };
      return { id, from, to, line, ends };
    });
  const pick = (id: string, more: boolean) =>
    onPick?.(!more ? [id] : picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  const write = (id: string) => (onChange ? (on: boolean) => setWriting(on ? id : null) : undefined);
  const chosen = things.filter((t) => picked.includes(t.id));
  const lone = chosen.length === 1 && picked.length === 1 ? chosen[0] : undefined;
  const line = !chosen.length ? joined.find((l) => picked.includes(l.id)) : undefined;

  const keys = (e: KeyboardEvent, t: CanvasThing) => {
    if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    if (e.key === "Enter" && lone?.id === t.id && onChange && writable.has(t.type)) setWriting(t.id);
    else pick(t.id, e.shiftKey);
  };
  const draw = (t: CanvasThing) => {
    const acts = {
      picked: picked.includes(t.id),
      writing: writing === t.id,
      onWriting: write(t.id),
      onChange: onChange && ((change: Record<string, unknown>) => onChange(t.id, change)),
    };
    switch (t.type) {
      case "sticky":
        return <StickyNote {...t} {...acts} />;
      case "shape":
        return <CanvasShape {...t} {...acts} />;
      case "other":
        return t.draw({ picked: acts.picked, pick: (on) => onPick?.(on ? [t.id] : []) });
      default:
        return (
          <CanvasItem
            {...t}
            {...acts}
            onOpen={onOpen && (() => onOpen(t.id))}
            onBranch={onBranch && ((how) => onBranch(t.id, how))}
            onIssue={onIssue && ((card) => onIssue(t.id, card))}
          />
        );
    }
  };
  const place = (t: CanvasThing) => {
    const spot = { transform: `translate(${t.x}px, ${t.y}px)` };
    if (t.type === "other")
      return (
        <div
          key={t.id}
          data-thing={t.id}
          className={cn(
            "absolute top-0 left-0 w-max",
            picked.includes(t.id) && t.layer !== "under" && "z-10",
          )}
          style={spot}
        >
          {draw(t)}
        </div>
      );
    return (
      <div
        key={t.id}
        data-thing={t.id}
        role="group"
        aria-label={thingName(t) || undefined}
        tabIndex={onPick ? 0 : undefined}
        onClick={(e) => {
          if (!onPick) return;
          e.stopPropagation();
          pick(t.id, e.shiftKey || e.metaKey || e.ctrlKey);
        }}
        onDoubleClick={() => onChange && writable.has(t.type) && setWriting(t.id)}
        onKeyDown={(e) => keys(e, t)}
        className="absolute top-0 left-0 w-max rounded-control outline-offset-3"
        style={spot}
      >
        {draw(t)}
        {lone?.id === t.id && onChange && !writing && (
          <Marks zoom={view.zoom} corners={sizable.has(t.type)} />
        )}
      </div>
    );
  };
  const on = (p: { x: number; y: number }) => ({ x: p.x * view.zoom + view.x, y: p.y * view.zoom + view.y });
  const over = () => {
    if (writing) return null;
    if (bar && (barAt || chosen.length)) {
      const all = barAt ?? together(chosen.map((t) => boxes.get(t.id)).filter((b) => b !== undefined));
      if (!all) return null;
      const a = on(all);
      const z = on({ x: all.x + all.w, y: all.y + all.h });
      const title = Math.max(0, ...chosen.map((t) => (t.type === "frame" ? (t.size ?? 13) : 0)));
      return (
        <Over
          at={(a.x + z.x) / 2}
          top={a.y}
          bottom={z.y}
          gap={gap ?? (title ? 15 + title * 1.5 : 16)}
          room={room}
          aside={aside}
        >
          {bar}
        </Over>
      );
    }
    if (!lineBar || !line) return null;
    const path = linePath(line.ends, line.line);
    const size = labelSize(line.line, (line.line.look ?? look) === "sketch");
    const half = line.line.text ? size * 0.75 : 0;
    const grips = [
      ...path.corners,
      ...path.corners.slice(1).map((b, i) => {
        const a = path.corners[i] ?? b;
        return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      }),
    ];
    /** The first free place, going up or down from the middle. */
    const clear = (way: 1 | -1) => {
      let y = path.middle.y + way * half;
      for (let i = 0; i < 6; i++) {
        const hit = grips.filter((m) => {
          const far = (m.y - y) * way * view.zoom;
          return Math.abs(m.x - path.middle.x) * view.zoom < (half ? 296 : 224) && far > 6 && far < 76;
        });
        if (!hit.length) break;
        y = way < 0 ? Math.min(...hit.map((m) => m.y)) : Math.max(...hit.map((m) => m.y));
      }
      return y * view.zoom + view.y;
    };
    return (
      <Over at={on(path.middle).x} top={clear(-1)} bottom={clear(1) + 4} gap={20} room={room} aside={aside}>
        {lineBar}
      </Over>
    );
  };
  const gapSize = 24 * view.zoom;
  const dot = (1.7 * view.zoom) / 2;
  return (
    <CanvasGroundProvider value={{ sketch: look === "sketch", zoom: view.zoom, picture: !!picture }}>
      <div
        ref={root}
        data-canvas=""
        role="group"
        aria-label={label}
        onClick={(e) => {
          if (e.target === e.currentTarget || (e.target as Element).closest("[data-ground]") === e.target)
            onPick?.([]);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && picked.length && !e.defaultPrevented) onPick?.([]);
        }}
        className={cn(
          "relative size-full overflow-hidden bg-canvas-ground text-ui text-foreground",
          className,
        )}
      >
        <svg data-ground="" className="absolute inset-0 size-full" aria-hidden="true">
          <pattern
            id={dots}
            x={view.x % gapSize}
            y={view.y % gapSize}
            width={gapSize}
            height={gapSize}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(-${1 + gapSize / 2},-${1 + gapSize / 2})`}
          >
            <circle cx={dot} cy={dot} r={dot} fill="var(--grid-dot)" />
          </pattern>
          {!picture && (
            <rect width="100%" height="100%" fill={`url(#${dots})`} className="pointer-events-none" />
          )}
        </svg>
        <div
          inert={picture}
          className="absolute top-0 left-0 size-0 origin-top-left"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
            visibility: room.w ? undefined : "hidden",
          }}
        >
          {things.filter((t) => layer(t) === "under").map(place)}
          {joined.map(({ id, from, to, line: l, ends }) => (
            <ConnectorLine
              key={id}
              {...l}
              ends={ends}
              picked={picked.includes(id)}
              label={
                onPick &&
                words.lineFrom(
                  thingName(byId.get(from) as CanvasThing),
                  thingName(byId.get(to) as CanvasThing),
                )
              }
              onPick={onPick && ((more) => pick(id, more))}
              onWriting={write(id)}
            />
          ))}
          {things.filter((t) => !layer(t)).map(place)}
          {joined.map(({ id, line: l, ends }) => (
            <ConnectorLabel
              key={id}
              {...l}
              ends={ends}
              writing={writing === id}
              onWriting={write(id)}
              onChange={onChange && ((change) => onChange(id, change))}
              onPick={onPick && ((more) => pick(id, more))}
            />
          ))}
          {things.filter((t) => layer(t) === "over").map(place)}
          {line && onChange && picked.length === 1 && writing !== line.id && (
            <LineGrips
              ends={line.ends}
              line={line.line}
              onChange={(change) => onChange(line.id, change)}
              onSide={(end, side) =>
                onChange(line.id, {
                  sides: end === "from" ? [side, line.ends.arrives] : [line.ends.leaves, side],
                })
              }
            />
          )}
        </div>
        {over()}
        {children}
      </div>
    </CanvasGroundProvider>
  );
}

const spots = [
  ["0%", "0%"],
  ["100%", "0%"],
  ["0%", "100%"],
  ["100%", "100%"],
];
const sidesAt = [
  ["50%", "0%"],
  ["100%", "50%"],
  ["50%", "100%"],
  ["0%", "50%"],
];
/** The corners and the points for lines of the thing that is picked. They only show where they will be. */
function Marks({ zoom, corners }: { zoom: number; corners: boolean }) {
  const at = ([left, top]: string[]) => ({
    left,
    top,
    transform: `translate(-50%, -50%) scale(${1 / zoom})`,
  });
  return (
    <span aria-hidden="true">
      {corners && spots.map((p) => <span key={String(p)} className="cv-corner" style={at(p)} />)}
      {sidesAt.map((p) => (
        <span key={String(p)} className="cv-point" style={at(p)} />
      ))}
    </span>
  );
}
