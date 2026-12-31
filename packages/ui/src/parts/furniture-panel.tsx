import { Search, X } from "lucide-react";
import {
  createElement,
  type DragEvent,
  type PointerEvent,
  type ReactElement,
  useDeferredValue,
  useRef,
  useState,
} from "react";
import {
  lengthText,
  type OpeningKind,
  openingKinds,
  openingWidths,
  type PlanUnit,
  sizeText,
  wallSizes,
} from "#lib/floor";
import {
  type PieceDrawing,
  type PieceGroup,
  type PieceId,
  type PieceShape,
  pieceGroups,
} from "#lib/floor-pieces.generated";
import { cn, reducedMotion } from "#lib/utils";
import { useWords } from "#lib/words";
import { IconButton } from "./icon-button";

const drawings = new Map(pieceGroups.flatMap((g) => g.list.map((p) => [p.id, p] as const)));
export const pieceSize = (piece: PieceId) => {
  const { w, d } = drawings.get(piece) as PieceDrawing;
  return { w, d };
};
/** Every group with its pieces, in the order of the panel. */
export const furniture: { id: PieceGroup; pieces: PieceId[] }[] = pieceGroups.map((g) => ({
  id: g.id,
  pieces: g.list.map((p) => p.id),
}));
const drawn = ([tag, attributes, inside]: PieceShape, key: number): ReactElement =>
  createElement(tag, { key, ...attributes }, inside?.map(drawn));

export interface FurniturePieceProps {
  piece: PieceId;
  /** Width and depth in centimetres. The drawing follows both. */
  w: number;
  d: number;
  /** Left and right swapped. */
  flip?: boolean;
}
/** A piece of furniture from above, for inside an svg. */
export function FurniturePiece({ piece, w, d, flip }: FurniturePieceProps) {
  const drawing = drawings.get(piece);
  if (!drawing)
    return (
      <rect width={w} height={d} rx={4} fill="var(--fl-paper)" stroke="var(--fl-line)" strokeWidth={1.8} />
    );
  return (
    <g transform={`${flip ? `translate(${w} 0) scale(-1 1) ` : ""}scale(${w / drawing.w} ${d / drawing.d})`}>
      {drawing.art.map(drawn)}
    </g>
  );
}

const ink = "var(--fl-line)";
const plain = { fill: "none", stroke: ink };
/** A door, a window or a gap around its own middle, in a wall this thick. It opens downwards, with its hinge on the left. */
export function OpeningArt({ kind, w, t }: { kind: OpeningKind; w: number; t: number }) {
  const h = w / 2;
  const e = t / 2;
  const jambs = <path d={`M${1 - h} ${-e}V${e}M${h - 1} ${-e}V${e}`} {...plain} />;
  const gap = <rect x={-h} y={-e - 0.8} width={w} height={t + 1.6} fill="var(--fl-floor)" stroke="none" />;
  const soft = { fill: "none", stroke: "var(--fl-soft)", strokeDasharray: "5 3" };
  const glass = { fill: "var(--fl-blue)", stroke: ink };
  const leaf = (r: number, back?: boolean) => (
    <g transform={back ? "scale(-1 1)" : undefined}>
      <path d={`M${2 - h + r} 1A${r} ${r} 0 0 1 ${2 - h} ${1 + r}`} {...soft} />
      <rect x={1 - h} y={1} width={5} height={r} fill="var(--fl-paper)" stroke={ink} />
    </g>
  );
  const body = () => {
    switch (kind) {
      case "door":
        return leaf(Math.max(8, w - 3));
      case "double-door":
        return (
          <>
            {leaf(Math.max(8, h - 3))}
            {leaf(Math.max(8, h - 3), true)}
          </>
        );
      case "sliding-door": {
        const s = Math.min(5, e - 1);
        return (
          <>
            <rect x={2 - h} y={-s - 0.5} width={h + 2} height={s} {...glass} />
            <rect x={-4} y={0.5} width={h + 2} height={s} {...glass} />
            <path d={`M${-h * 0.32} ${e + 6}H${14 - h}l5 -3m-5 3l5 3`} {...plain} strokeWidth={1.2} />
          </>
        );
      }
      case "folding-door": {
        const n = Math.max(2, Math.round(w / 45)) * 2;
        const folds = Array.from(
          { length: n + 1 },
          (_, i) => `${i ? "L" : "M"}${4 - h + ((w * 0.72) / n) * i} ${i % 2 ? 34 : 0}`,
        ).join("");
        return (
          <>
            <path d={`M${2 - h} 0H${h - 2}`} {...soft} strokeWidth={1.2} strokeDasharray="6 5" />
            <path d={folds} {...plain} strokeWidth={5} />
            <path d={folds} fill="none" stroke="var(--fl-blue)" strokeWidth={2} />
          </>
        );
      }
      case "garage-door": {
        const n = Math.max(2, Math.round(w / 50));
        const seams = Array.from(
          { length: n - 1 },
          (_, i) => `M${2 - h + ((w - 4) / n) * (i + 1)} -4V4`,
        ).join("");
        return (
          <>
            <rect x={2 - h} y={-4} width={w - 4} height={8} fill="var(--fl-metal)" stroke={ink} />
            <path d={seams} {...plain} />
            <path d={`M${6 - h} ${e}V${e + 42}H${h - 6}V${e}`} {...soft} />
            <path d={`M0 ${e + 34}V${e + 10}l-5 6M0 ${e + 10}l5 6`} {...plain} strokeWidth={1.2} />
          </>
        );
      }
      case "opening":
        return <path d={`M${5 - h} 0H${h - 5}`} {...soft} strokeDasharray="6 5" />;
      case "window": {
        const g = Math.min(3, e - 2);
        return (
          <>
            <rect x={0.9 - h} y={-e} width={w - 1.8} height={t} fill="var(--fl-paper)" stroke={ink} />
            <rect x={6 - h} y={-g} width={w - 12} height={g * 2} {...glass} />
            <path d={`M${6 - h} ${-e}V${e}M${h - 6} ${-e}V${e}M-1.5 ${-e}V${e}M1.5 ${-e}V${e}`} {...plain} />
          </>
        );
      }
      case "bay-window": {
        const k = w * 0.21;
        const y = e + 48;
        return (
          <>
            <path
              d={`M${1 - h} ${-e}H${h - 1}V${e}L${h - k} ${y}H${k - h}L${1 - h} ${e}Z`}
              fill="var(--fl-floor)"
              stroke={ink}
            />
            <path
              d={`M${1 - h} ${1 - e}V${e}L${k - h} ${y}H${h - k}L${h - 1} ${e}V${1 - e}H${h - 10}V${e - 3}L${h - k - 4} ${y - 9}H${k + 4 - h}L${10 - h} ${e - 3}V${1 - e}Z`}
              {...glass}
            />
            <path d={`M${k + 4 - h} ${y - 9}l-4 9M${h - k - 4} ${y - 9}l4 9M0 ${y - 9}v9`} {...plain} />
          </>
        );
      }
    }
  };
  return (
    <g strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {kind !== "window" && gap}
      {kind !== "window" && kind !== "bay-window" && jambs}
      {body()}
    </g>
  );
}
const depths: Partial<Record<OpeningKind, number>> = {
  "folding-door": 40,
  "bay-window": 60,
  "garage-door": 56,
};
/** An opening in a short piece of wall, to pick it from. */
export function OpeningPicture({ kind }: { kind: OpeningKind }) {
  const w = openingWidths[kind];
  const deep = kind === "door" ? w : kind === "double-door" ? w / 2 : (depths[kind] ?? 14);
  const wide = w + 44;
  const t = wallSizes.normal;
  return (
    <svg viewBox={`${-wide / 2} -12 ${wide} ${deep + 22}`} className="size-full" aria-hidden="true">
      <rect x={-wide / 2} y={-t / 2} width={wide} height={t} fill="var(--fl-wall)" />
      <OpeningArt kind={kind} w={w} t={t} />
    </svg>
  );
}

interface Tile {
  id: PieceId | OpeningKind;
  name: string;
  /** Everything that finds it. */
  words: string;
  size: string;
  picture: ReactElement;
}
export interface FurniturePanelProps {
  /** The unit of the plan: sizes are in centimetres, or in feet and inches. */
  unit: PlanUnit;
  /** Adds a piece, a door or a window. A click or a press on Enter does it. */
  onAdd: (id: PieceId | OpeningKind) => void;
  /** Called when somebody takes a piece to put it at a spot. */
  onCarry?: (e: PointerEvent, id: PieceId | OpeningKind) => void;
  onClose: () => void;
  /** Without doors and windows, for a phone, where walls aren't drawn. */
  furnitureOnly?: boolean;
  className?: string;
}
/** Everything that can stand in a house. It stays open while somebody works on a FloorPlan. */
export function FurniturePanel({
  unit,
  onAdd,
  onCarry,
  onClose,
  furnitureOnly,
  className,
}: FurniturePanelProps) {
  const { floor: words, clear, close } = useWords();
  const [typed, setTyped] = useState("");
  const wanted = useDeferredValue(typed).toLowerCase().trim().split(/\s+/).filter(Boolean);
  const [at, setAt] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const sections = () => [...(box.current?.querySelectorAll<HTMLElement>("section") ?? [])];

  const openings = openingKinds.map((kind): Tile => {
    const w = openingWidths[kind];
    return {
      id: kind,
      name: words.openings[kind],
      words: `${words.openings[kind]} ${words.openingWords[kind]} ${words.groups.doors[0]}`,
      size: unit === "m" ? `${w} cm` : lengthText(w, unit),
      picture: <OpeningPicture kind={kind} />,
    };
  });
  const groups: { id: PieceGroup | "doors"; tiles: Tile[] }[] = [
    { id: "doors", tiles: furnitureOnly ? [] : openings },
    ...pieceGroups.map((group) => ({
      id: group.id,
      tiles: group.list.map(({ id, w, d }): Tile => {
        const [name, others] = words.pieces[id];
        return {
          id,
          name,
          words: `${name} ${others} ${words.groups[group.id][0]}`,
          size: sizeText(w, d, unit),
          picture: (
            <svg
              viewBox={`-2 -2 ${w + 4} ${d + 4}`}
              className="h-full max-h-14 max-w-full"
              style={{ width: Math.min(76, 22 + w * 0.3) }}
              aria-hidden="true"
            >
              <FurniturePiece piece={id} w={w} d={d} />
            </svg>
          ),
        };
      }),
    })),
  ];
  const found = groups
    .map((g) => ({
      ...g,
      tiles: g.tiles.filter((t) => wanted.every((w) => t.words.toLowerCase().includes(w))),
    }))
    .filter((g) => g.tiles.length);
  const go = (i: number) => {
    setAt(i);
    const top = sections()[i]?.offsetTop;
    box.current?.scrollTo({ top, behavior: reducedMotion() ? "auto" : "smooth" });
  };
  const read = () => {
    const el = box.current;
    if (!el) return;
    const i = sections().findLastIndex((s) => s.offsetTop <= el.scrollTop + 24);
    // The last groups can be too short to reach the top. The one that was asked for stays marked.
    const end = el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    setAt(end ? Math.max(i, at) : Math.max(0, i));
  };
  return (
    <section
      aria-label={words.tools.furniture}
      className={cn(
        "mg-pop flex w-76 flex-col overflow-hidden rounded-overlay border border-border bg-popover text-ui text-foreground shadow-overlay",
        className,
      )}
    >
      <header className="flex items-center pt-2.5 pr-2 pl-3.5">
        <h2 className="flex-1 font-semibold">{words.tools.furniture}</h2>
        <IconButton label={close} onClick={onClose}>
          <X size={15} aria-hidden="true" />
        </IconButton>
      </header>
      <div className="mx-3 mt-1.5 flex h-8 items-center gap-2 rounded-control border border-input bg-surface px-2.5 focus-within:border-ring pointer-coarse:h-11">
        <Search size={14} className="text-muted-foreground" aria-hidden="true" />
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key !== "Escape") return;
            if (typed) setTyped("");
            else onClose();
          }}
          placeholder={words.search}
          aria-label={words.find}
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-placeholder focus-visible:outline-none"
        />
        {typed && (
          <button
            type="button"
            aria-label={clear}
            onClick={() => setTyped("")}
            className="reach text-muted-foreground"
          >
            <X size={13} aria-hidden="true" />
          </button>
        )}
      </div>
      {!wanted.length && (
        <nav aria-label={words.rooms} className="mx-3 mt-2 flex flex-wrap gap-1">
          {found.map((g, i) => (
            <button
              key={g.id}
              type="button"
              aria-current={at === i || undefined}
              onClick={() => go(i)}
              className={cn(
                "reach h-7 rounded-control px-2 text-meta",
                at === i
                  ? "bg-nav-active font-medium"
                  : "text-muted-foreground hover:bg-hover hover:text-foreground",
              )}
            >
              {words.groups[g.id][1]}
            </button>
          ))}
        </nav>
      )}
      <div
        ref={box}
        onScroll={read}
        className="relative mt-2 min-h-0 flex-1 overflow-y-auto border-t border-border px-3 pb-3"
      >
        {found.map((g) => (
          <section key={g.id} aria-label={words.groups[g.id][0]}>
            <h3 className="pt-2.5 pb-1 text-meta text-muted-foreground">{words.groups[g.id][0]}</h3>
            <div className="grid grid-cols-3 gap-1">
              {g.tiles.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  title={words.sized(t.name, t.size)}
                  onPointerDown={onCarry && ((e) => onCarry(e, t.id))}
                  onDragStart={(e: DragEvent) => e.preventDefault()}
                  onClick={() => onAdd(t.id)}
                  className="flex min-w-0 cursor-grab touch-pan-y flex-col items-center rounded-control px-1 pt-2 pb-1.5 transition-transform duration-fast select-none hover:bg-hover active:scale-[0.97]"
                >
                  <span className="grid h-14 w-full place-items-center">{t.picture}</span>
                  <span className="mt-1 w-full truncate text-center text-tiny">{t.name}</span>
                  <span className="text-mini text-muted-foreground tabular-nums">{t.size}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
        {!found.length && (
          <p role="status" className="py-10 text-center text-muted-foreground">
            {words.nothing(typed)}
          </p>
        )}
      </div>
      <p className="border-t border-border px-3.5 py-2 text-tiny text-muted-foreground">{words.add}</p>
    </section>
  );
}
