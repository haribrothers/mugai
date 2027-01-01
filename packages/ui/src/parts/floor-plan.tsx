import {
  Armchair,
  BrickWall,
  ChevronDown,
  DoorOpen,
  FlipHorizontal2,
  FlipVertical2,
  Image,
  Layers,
  type LucideIcon,
  MoreHorizontal,
  MousePointer2,
  Ruler,
  RulerDimensionLine,
  Sheet,
  SquareDashed,
  Trash2,
  X,
} from "lucide-react";
import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";
import { type CanvasColor, canvasColors } from "#lib/canvas";
import { useCanvasGround } from "#lib/canvas-context";
import {
  areaOf,
  areaText,
  dropPart,
  endsOf,
  type FloorPart,
  type FloorPlanData,
  lengthText,
  lineEnds,
  nudgePart,
  type OpeningKind,
  openingAt,
  openingKinds,
  outside,
  type PlanMeasure,
  type PlanUnit,
  partBox,
  pathOf,
  planBox,
  type Room,
  readLength,
  setLength,
  setOpening,
  setRoomSize,
  shapeOf,
  square,
  wallLength,
  wallSizes,
} from "#lib/floor";
import type { PieceId } from "#lib/floor-pieces.generated";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
} from "#ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";
import { Tooltip } from "#ui/tooltip";
import { BarButton, BarDivider, BarMenu, barTrigger, canvasBar, Swatches } from "./canvas-bar";
import { Words } from "./canvas-text";
import { FurniturePiece, OpeningArt, OpeningPicture } from "./furniture-panel";

type Change = (plan: FloorPlanData) => void;
interface PartProps {
  plan: FloorPlanData;
  part?: FloorPart | null;
  onPart?: (part: FloorPart | null) => void;
  onChange?: Change;
}
/** The picked part as it is after a change: a room is known by its walls, and those can have new ids. */
function still(plan: FloorPlanData, part: FloorPart, was: FloorPlanData): FloorPart | null {
  if (partBox(plan, part)) return part;
  if (part.kind !== "room") return null;
  const old = shapeOf(was).rooms.find((r) => r.key === part.id);
  const now = shapeOf(plan).rooms.find((r) => old?.tag && r.tag?.id === old.tag.id);
  return now ? { kind: "room", id: now.key } : null;
}
/** What the keyboard does to a part: Enter picks it, the arrow keys move it and Backspace deletes it. */
function usePart({ plan, part, onPart, onChange }: PartProps) {
  const step = plan.unit === "ft" ? 2.54 : 1;
  return (own: FloorPart, name: string) => {
    const on = part?.kind === own.kind && part.id === own.id;
    const keys = (e: KeyboardEvent) => {
      const used = () => {
        e.preventDefault();
        e.stopPropagation();
      };
      if (e.key === "Enter" || e.key === " ") {
        used();
        onPart?.(own);
        return;
      }
      if (!on) return;
      if (e.key === "Escape") {
        used();
        onPart?.(null);
        return;
      }
      if (!onChange) return;
      const by = (e.shiftKey ? 10 : 1) * step;
      const way = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.key];
      if (way) {
        used();
        const next = nudgePart(plan, own, way[0] ?? 0, way[1] ?? 0);
        if (next) onChange(next);
      } else if (e.key === "Backspace" || e.key === "Delete") {
        used();
        // The part goes, so the focus goes to the name of the plan.
        e.currentTarget.closest("[data-plan]")?.querySelector("button")?.focus();
        onPart?.(null);
        onChange(dropPart(plan, own));
      } else if (own.kind === "opening" && (e.key === "r" || e.key === "f")) {
        used();
        onChange(turned(plan, own.id, e.key === "r" ? "side" : "swing"));
      }
    };
    return {
      role: "button",
      tabIndex: 0,
      "aria-label": name,
      "aria-pressed": on,
      "data-kind": own.kind,
      "data-on": on ? "" : undefined,
      onKeyDown: keys,
      onClick: () => onPart?.(own),
    } as const;
  };
}
const turned = (plan: FloorPlanData, id: string, how: "side" | "swing"): FloorPlanData => ({
  ...plan,
  openings: plan.openings.map((o) => (o.id === id ? { ...o, [how]: !o[how] } : o)),
});

/** The picture to draw over. One that can't be shown keeps its place and says so, and drawing goes on. */
function Traced({ src, x, y, w, h }: NonNullable<FloorPlanData["trace"]>) {
  const words = useWords().floor;
  const [bad, setBad] = useState("");
  if (src && bad !== src)
    return (
      <image
        href={src}
        x={x}
        y={y}
        width={w}
        height={h}
        preserveAspectRatio="none"
        opacity={0.5}
        onError={() => setBad(src)}
      />
    );
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill="var(--fl-floor)"
        stroke="var(--fl-soft)"
        strokeDasharray="6 5"
      />
      <text
        x={x + w / 2}
        y={y + h / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={w / 34}
        fill="var(--fl-soft)"
      >
        {words.noPicture}
      </text>
    </g>
  );
}
const floorFill = (room: Room) =>
  room.tag?.fill && room.tag.fill !== "paper"
    ? `color-mix(in oklab, var(--cv-${room.tag.fill}) 62%, var(--fl-floor))`
    : "var(--fl-floor)";
/** The floors, the picture to draw over, the walls, and the doors and windows in them. */
function PlanArt({ plan }: { plan: FloorPlanData }) {
  const { rooms, walls, joints } = shapeOf(plan);
  return (
    <>
      {rooms.map((r) => (
        <path
          key={r.key}
          d={[r.middle, ...r.holes].map(pathOf).join("")}
          fillRule="evenodd"
          fill={floorFill(r)}
        />
      ))}
      {plan.trace && !plan.trace.hidden && <Traced {...plan.trace} />}
      <path
        d={[...walls.values(), ...joints].join("")}
        fill="var(--fl-wall)"
        stroke="var(--fl-wall)"
        strokeWidth={0.6}
        strokeLinejoin="round"
      />
      {plan.openings.map((o) => {
        const at = openingAt(plan, o);
        return (
          at && (
            <g key={o.id} transform={at.move}>
              <OpeningArt kind={o.kind} w={o.w} t={at.t} />
            </g>
          )
        );
      })}
    </>
  );
}

export interface FloorPlanProps extends PartProps {
  /** Its walls, doors and windows can be picked. At rest it is a drawing with a name. */
  open?: boolean;
  /** Called when somebody opens the plan at its name or one of its parts. */
  onOpen?: (part?: FloorPart) => void;
}
/** A house or a flat from above, for on a canvas: walls, rooms, doors and windows. Furniture lies over it, and FloorPlanWords over both. */
export function FloorPlan({ plan, open, onOpen, part, onPart, onChange }: FloorPlanProps) {
  const words = useWords().floor;
  const { zoom, picture } = useCanvasGround();
  const [naming, setNaming] = useState(false);
  const about = useId();
  const live = usePart({ plan, part, onPart, onChange });
  const { rooms, walls } = shapeOf(plan);
  const box = planBox(plan);
  const title = plan.title || words.plan;
  const area = areaText(
    rooms.reduce((sum, r) => sum + areaOf(r, plan), 0),
    plan.unit,
    words,
  );
  /** Thin walls are easier to hit than they are thick. */
  const reach = Math.max(0, 12 / zoom);
  const acts = (own: FloorPart, name: string) =>
    open
      ? { ...live(own, name), "aria-describedby": onChange && about }
      : { "aria-hidden": true, onClick: onOpen && (() => onOpen(own)) };
  const room = part?.kind === "room" && rooms.find((r) => r.key === part.id);
  return (
    <div
      data-plan=""
      className={cn(
        "relative rounded-control border-[1.5px]",
        !plan.walls.length && "border-dashed",
        open ? "border-ring" : "fl-edge",
      )}
      style={{
        width: box.w,
        height: box.h,
        background: "color-mix(in oklab, var(--fl-floor) 46%, transparent)",
      }}
    >
      <div
        className="absolute bottom-full left-0 flex origin-bottom-left items-baseline gap-2 px-1 pb-1.5 whitespace-nowrap"
        style={{ transform: `scale(${picture ? 1 : clamp(1 / zoom, 0.7, 3)})` }}
      >
        {naming ? (
          <Words
            value={plan.title}
            single
            label={words.title}
            placeholder={words.plan}
            writing
            onWriting={setNaming}
            onChange={(name) => onChange?.({ ...plan, title: name })}
            className="min-w-10 text-ui font-semibold text-muted-foreground"
          />
        ) : onOpen || (open && onChange) ? (
          <button
            type="button"
            aria-label={open ? undefined : words.open(title)}
            onClick={() => (open ? onChange && setNaming(true) : onOpen?.())}
            className="rounded-badge text-ui font-semibold text-muted-foreground"
          >
            {title}
          </button>
        ) : (
          <span className="text-ui font-semibold text-muted-foreground">{title}</span>
        )}
        {rooms.length > 0 && <span className="text-meta text-muted-foreground tabular-nums">{area}</span>}
      </div>
      {open && onChange && (
        <span id={about} hidden>
          {words.move}
        </span>
      )}
      <svg
        className="absolute -top-[1.5px] -left-[1.5px] overflow-visible"
        width={box.w}
        height={box.h}
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        role="group"
        aria-label={words.summary(title, rooms.length, area)}
      >
        <PlanArt plan={plan} />
        {room && <path className="fl-room" d={pathOf(room.floor)} />}
        {plan.walls.map((w) => {
          const ends = endsOf(plan, w);
          if (!ends) return null;
          const [a, z] = ends;
          const long = wallLength(plan, w);
          const x = (-(z.y - a.y) / long) * (reach / 2);
          const y = ((z.x - a.x) / long) * (reach / 2);
          const wide = [
            { x: a.x + x, y: a.y + y },
            { x: z.x + x, y: z.y + y },
            { x: z.x - x, y: z.y - y },
            { x: a.x - x, y: a.y - y },
          ];
          return (
            <path
              key={w.id}
              className="fl-hit"
              {...acts({ kind: "wall", id: w.id }, words.part(words.parts.wall, lengthText(long, plan.unit)))}
              d={w.t < reach ? pathOf(wide) : walls.get(w.id)}
            />
          );
        })}
        {plan.openings.map((o) => {
          const at = openingAt(plan, o);
          if (!at) return null;
          const h = Math.max(at.t, reach) + 4;
          const deep = o.kind === "bay-window" ? 48 : o.kind === "folding-door" ? 34 : 0;
          return (
            <rect
              key={o.id}
              className="fl-hit"
              {...acts(
                { kind: "opening", id: o.id },
                words.part(words.openings[o.kind], lengthText(o.w, plan.unit)),
              )}
              transform={at.move}
              x={-o.w / 2}
              y={-h / 2}
              width={o.w}
              height={h + deep}
              rx={2}
            />
          );
        })}
      </svg>
      {!plan.walls.length && open && !plan.trace && (
        <p className="pointer-events-none absolute inset-0 grid place-items-center text-center text-muted-foreground">
          <span style={{ transform: `scale(${clamp(1 / zoom, 0.7, 3)})` }}>{words.empty}</span>
        </p>
      )}
    </div>
  );
}

/** A room's name and area, smaller where there is little space. */
function roomWords(room: Room, plan: FloorPlanData, area: string) {
  const name = plan.names === false ? "" : (room.tag?.name ?? "");
  const size = plan.sizes === false ? "" : area;
  const wide = Math.max(name.length * 10.6, size.length * 8.8, 1);
  const k = clamp(Math.min((room.w * 0.94) / wide, (room.h * 0.86) / (name && size ? 42 : 22)), 0.42, 1);
  return { name, size, k, wide: wide * k + 8 };
}
function Measure({ line, unit, on }: { line: PlanMeasure; unit: PlanUnit; on?: boolean }) {
  const [a, z] = lineEnds(line);
  const long = Math.hypot(z.x - a.x, z.y - a.y);
  if (long < 1) return null;
  const text = lengthText(long, unit);
  const turn = (Math.atan2(z.y - a.y, z.x - a.x) * 180) / Math.PI;
  /** Words are never upside down. */
  const over = turn > 91 || turn <= -89;
  const fits = long > text.length * 9 + 24;
  const way = Math.sign(line.off);
  const color = on ? "var(--ring)" : "var(--fl-measure)";
  return (
    <g
      transform={`translate(${a.x} ${a.y}) rotate(${turn})`}
      fill="none"
      stroke={color}
      strokeWidth={on ? 2 : 1.5}
      strokeLinecap="round"
    >
      {Math.abs(line.off) > 10 && (
        <path
          d={`M0 ${-way * 8}V${-line.off + way * 12}M${long} ${-way * 8}V${-line.off + way * 12}`}
          strokeWidth={0.9}
          opacity={0.5}
        />
      )}
      <path d={`M0 0H${long}M0 -8V8M-5 5L5 -5M${long} -8V8M${long - 5} 5L${long + 5} -5`} />
      <text
        transform={`translate(${long / 2} ${fits ? 0 : over ? 16 : -16}) rotate(${over ? 180 : 0})`}
        y={5.4}
        textAnchor="middle"
        fontSize={16}
        fill={color}
        stroke="var(--canvas-ground)"
        strokeWidth={6}
        paintOrder="stroke"
        strokeLinejoin="round"
      >
        {text}
      </text>
    </g>
  );
}
/** What is written on a plan: the names and areas of its rooms, and its measurements. It lies over the furniture, so it can always be read. */
export function FloorPlanWords({ plan, open, part, onPart, onChange }: Omit<FloorPlanProps, "onOpen">) {
  const words = useWords().floor;
  const live = usePart({ plan, part, onPart, onChange });
  const { zoom } = useCanvasGround();
  const box = planBox(plan);
  const lines = plan.measures === false ? [] : plan.lines;
  const wall = open && part?.kind === "wall" && plan.walls.find((w) => w.id === part.id);
  return (
    <svg
      data-plan=""
      className="pointer-events-none block overflow-visible"
      width={box.w}
      height={box.h}
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      role="group"
      aria-label={plan.title || words.plan}
    >
      {shapeOf(plan).rooms.map((r) => {
        const area = areaText(areaOf(r, plan), plan.unit, words);
        const { name, size, k, wide } = roomWords(r, plan, area);
        return (
          <g key={r.key}>
            <g
              transform={`translate(${r.name.x} ${r.name.y}) scale(${k})`}
              textAnchor="middle"
              paintOrder="stroke"
              stroke="var(--fl-halo)"
              strokeWidth={4}
              strokeLinejoin="round"
            >
              {name && (
                <text y={size ? -3 : 6} fontSize={19} fontWeight={600} fill="var(--foreground)">
                  {name}
                </text>
              )}
              {size && (
                <text y={name ? 18 : 6} fontSize={16} fill="var(--muted-foreground)">
                  {size}
                </text>
              )}
            </g>
            {open && (
              <rect
                className="fl-hit"
                {...live({ kind: "room", id: r.key }, words.room(r.tag?.name ?? "", area))}
                x={r.name.x - wide / 2}
                y={r.name.y - 22 * k}
                width={wide}
                height={46 * k}
                rx={4}
              />
            )}
          </g>
        );
      })}
      {lines.map((l) => {
        const [a, z] = lineEnds(l);
        const on = part?.kind === "line" && part.id === l.id;
        const long = lengthText(Math.hypot(z.x - a.x, z.y - a.y), plan.unit);
        return (
          <g key={l.id}>
            <Measure line={l} unit={plan.unit} on={on} />
            {open && (
              <path
                className="fl-hit"
                {...live({ kind: "line", id: l.id }, words.part(words.parts.line, long))}
                d={`M${a.x} ${a.y}L${z.x} ${z.y}`}
                strokeWidth={Math.max(16, 16 / zoom)}
              />
            )}
          </g>
        );
      })}
      {/* The ends of the picked wall. They only show where it stops. */}
      {wall &&
        endsOf(plan, wall)?.map((c) => (
          <circle
            key={c.id}
            cx={c.x}
            cy={c.y}
            r={5.75 / zoom}
            fill="var(--popover)"
            stroke="var(--ring)"
            strokeWidth={2.5 / zoom}
          />
        ))}
    </svg>
  );
}

export interface FurnitureOnPlanProps {
  piece: PieceId;
  w: number;
  d: number;
  /** How far it is turned, in degrees. */
  turn?: number;
  flip?: boolean;
  picked?: boolean;
  /** Without it the piece can only be looked at. */
  onPick?: () => void;
}
/** A piece of furniture at its real size, turned as it stands. */
export function FurnitureOnPlan({ piece, w, d, turn = 0, flip, picked, onPick }: FurnitureOnPlanProps) {
  const [name] = useWords().floor.pieces[piece];
  const angle = (turn * Math.PI) / 180;
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  const look = {
    className: cn("absolute top-1/2 left-1/2 rounded-mark", picked && "cv-on"),
    style: { width: w, height: d, transform: `translate(-50%, -50%) rotate(${turn}deg)` },
  };
  const art = (
    <svg width={w} height={d} className="block overflow-visible" aria-hidden="true">
      <FurniturePiece piece={piece} w={w} d={d} flip={flip} />
    </svg>
  );
  return (
    <div className="relative" style={{ width: w * c + d * s, height: w * s + d * c }}>
      {onPick ? (
        <button
          type="button"
          aria-label={name}
          title={name}
          aria-pressed={!!picked}
          onClick={onPick}
          {...look}
        >
          {art}
        </button>
      ) : (
        <div role="img" aria-label={name} title={name} {...look}>
          {art}
        </div>
      )}
    </div>
  );
}

/** A length somebody can type over. Enter or leaving it sets it, and anything that isn't a length goes back. */
function LengthField({
  label,
  name = label,
  hint,
  value,
  unit,
  small,
  onSet,
}: {
  label: string;
  name?: string;
  hint?: string;
  value: number;
  unit: PlanUnit;
  /** In centimetres, as doors are sold. */
  small?: boolean;
  onSet: (cm: number) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  const shown = small && unit === "m" ? String(Math.round(value)) : lengthText(value, unit);
  const text = typed ?? shown;
  const save = () => {
    const cm = typed === null || typed === shown ? null : readLength(typed, unit, small ? "cm" : "unit");
    setTyped(null);
    if (cm && Math.abs(cm - value) > 0.05) onSet(cm);
  };
  const field = (
    <label className="flex h-8 items-center gap-1 rounded-control px-1.5 text-muted-foreground focus-within:bg-hover hover:bg-hover">
      <span className="text-meta">{label}</span>
      <input
        value={text}
        aria-label={name}
        aria-description={hint}
        inputMode={unit === "m" ? "decimal" : "text"}
        onFocus={(e) => {
          const field = e.currentTarget;
          requestAnimationFrame(() => field.select());
        }}
        onChange={(e) => setTyped(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape" && typed !== null) {
            e.preventDefault();
            setTyped(null);
          }
          if (e.key !== "Escape" || typed !== null) e.stopPropagation();
        }}
        style={{ width: `${Math.max(3, text.length) + 1}ch` }}
        className="rounded-badge bg-transparent text-foreground tabular-nums"
      />
    </label>
  );
  return hint ? <Tooltip content={hint}>{field}</Tooltip> : field;
}
/** A room's name, typed or taken from the usual ones. */
function RoomName({ value, onName }: { value: string; onName: (name: string) => void }) {
  const words = useWords().floor;
  const [typed, setTyped] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const save = () => {
    if (typed !== null && typed.trim() !== value) onName(typed.trim());
    setTyped(null);
  };
  return (
    <div className="flex items-center">
      <input
        value={typed ?? value}
        placeholder={words.nameRoom}
        aria-label={words.roomName}
        onChange={(e) => setTyped(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") save();
          if (e.key === "Escape") setTyped(null);
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className="h-8 w-32 rounded-control bg-transparent px-2 font-medium placeholder:font-normal placeholder:text-placeholder focus:bg-hover"
      />
      <Popover open={open} onOpenChange={setOpen} side="bottom" align="start">
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-label={words.commonNames}
              title={words.commonNames}
              className={cn(barTrigger, "w-6 justify-center px-0")}
            >
              <ChevronDown size={11} aria-hidden="true" />
            </button>
          }
        />
        <PopoverContent aria-label={words.commonNames} className="grid w-72 grid-cols-2 gap-0.5 p-1.5">
          {words.names.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                setTyped(null);
                onName(name);
                setOpen(false);
              }}
              className="h-8 rounded-control px-2 text-left hover:bg-hover"
            >
              {name}
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}

export interface FloorBarProps {
  plan: FloorPlanData;
  part: FloorPart;
  onPart: (part: FloorPart | null) => void;
  onChange: Change;
  /** Gets the reason when a size can't be made: the walls beside it are in the way, or the wall is too short. */
  onBlocked?: (why: string) => void;
}
const floors = canvasColors.filter((c) => c !== "none" && c !== "ink");
const swings: OpeningKind[] = ["door", "folding-door"];
const sided: OpeningKind[] = [...swings, "double-door", "garage-door", "bay-window"];
/** The bar of the picked part of a plan. Give it to the canvas as `bar`, with `partBox` as `barAt`. */
export function FloorBar({ plan, part, onPart, onChange, onBlocked }: FloorBarProps) {
  const { floor: words, canvas } = useWords();
  const { unit } = plan;
  const set = (next: FloorPlanData | null, why = words.blocked) => {
    if (!next) return onBlocked?.(why);
    onChange(next);
    onPart(still(next, part, plan));
  };
  const bar = (label: string, body: ReactNode) => (
    <div data-float="" role="toolbar" aria-label={label} className={canvasBar}>
      {body}
      <BarDivider />
      <BarButton
        label={words.remove(label)}
        shortcut="Backspace"
        onClick={() => {
          onPart(null);
          onChange(dropPart(plan, part));
        }}
      >
        <Trash2 size={15} aria-hidden="true" />
      </BarButton>
    </div>
  );
  if (part.kind === "wall") {
    const wall = plan.walls.find((w) => w.id === part.id);
    if (!wall) return null;
    const size = wall.t <= 9 ? "thin" : wall.t >= 20 ? "thick" : "normal";
    return bar(
      words.parts.wall,
      <>
        <LengthField
          label={words.length}
          hint={words.lengthHint}
          value={wallLength(plan, wall)}
          unit={unit}
          onSet={(cm) => set(setLength(plan, wall.id, cm))}
        />
        <BarDivider />
        <BarMenu
          label={canvas.named(words.thickness, words.walls[size])}
          icon={<span className="text-meta">{words.walls[size]}</span>}
          options={(["thin", "normal", "thick"] as const).map((id) => ({
            id,
            name: words.sized(words.walls[id], lengthText(wallSizes[id], unit)),
            on: wall.t === wallSizes[id],
            run: () =>
              set({
                ...plan,
                walls: plan.walls.map((w) => (w === wall ? { ...w, t: wallSizes[id] } : w)),
              }),
          }))}
        />
      </>,
    );
  }
  if (part.kind === "opening") {
    const o = plan.openings.find((q) => q.id === part.id);
    if (!o) return null;
    return bar(
      words.openings[o.kind],
      <>
        <BarMenu
          label={words.kind}
          icon={<span className="text-meta">{words.openings[o.kind]}</span>}
          options={openingKinds.map((kind) => ({
            id: kind,
            name: words.openings[kind],
            on: kind === o.kind,
            run: () => set({ ...plan, openings: plan.openings.map((q) => (q === o ? { ...q, kind } : q)) }),
          }))}
        />
        <BarDivider />
        <LengthField
          label={words.width}
          value={o.w}
          unit={unit}
          small
          onSet={(w) => set(setOpening(plan, o.id, { w }), words.noRoom)}
        />
        {sided.includes(o.kind) && (
          <BarButton label={words.otherSide} shortcut="R" onClick={() => set(turned(plan, o.id, "side"))}>
            <FlipVertical2 size={15} aria-hidden="true" />
          </BarButton>
        )}
        {swings.includes(o.kind) && (
          <BarButton label={words.otherHinge} shortcut="F" onClick={() => set(turned(plan, o.id, "swing"))}>
            <FlipHorizontal2 size={15} aria-hidden="true" />
          </BarButton>
        )}
      </>,
    );
  }
  if (part.kind === "line") {
    const line = plan.lines.find((l) => l.id === part.id);
    if (!line) return null;
    const long = Math.hypot(line.x2 - line.x1, line.y2 - line.y1);
    return bar(words.parts.line, <span className="px-2 tabular-nums">{lengthText(long, unit)}</span>);
  }
  const room = shapeOf(plan).rooms.find((r) => r.key === part.id);
  if (!room) return null;
  const tag = (change: { name?: string; fill?: CanvasColor }) => {
    const old = room.tag ?? { id: `room-${room.key}`, name: "", x: room.name.x, y: room.name.y };
    set({ ...plan, rooms: [...plan.rooms.filter((r) => r !== room.tag), { ...old, ...change }] });
  };
  return bar(
    words.parts.room,
    <>
      <RoomName value={room.tag?.name ?? ""} onName={(name) => tag({ name })} />
      <Swatches<CanvasColor>
        label={words.floorColour}
        value={room.tag?.fill ?? "paper"}
        list={floors}
        onPick={(fill) => tag({ fill })}
      />
      <BarDivider />
      {square(room) ? (
        <>
          <LengthField
            label={words.w}
            name={words.width}
            value={room.w}
            unit={unit}
            onSet={(cm) => set(setRoomSize(plan, room, "x", cm))}
          />
          <LengthField
            label={words.d}
            name={words.depth}
            value={room.h}
            unit={unit}
            onSet={(cm) => set(setRoomSize(plan, room, "y", cm))}
          />
        </>
      ) : (
        <span className="px-2 text-muted-foreground tabular-nums">
          {areaText(areaOf(room, plan), unit, words)}
        </span>
      )}
    </>,
  );
}

export type FloorTool = "select" | "wall" | "room" | "opening" | "measure";
export interface FloorToolsProps {
  plan: FloorPlanData;
  onChange: Change;
  tool: FloorTool;
  onTool: (tool: FloorTool) => void;
  /** The kind of door or window that goes into the next wall. */
  opening: OpeningKind;
  onOpening: (kind: OpeningKind) => void;
  /** Whether the FurniturePanel is open. */
  furniture: boolean;
  onFurniture: () => void;
  /** Only the icons, where the canvas is narrower than 1050. */
  brief?: boolean;
  /** Above the zoom, where the canvas is narrower than 820. */
  low?: boolean;
  onList?: () => void;
  onFloor?: () => void;
  /** Gets a picture to draw over. */
  onTrace?: (file: File) => void;
  onScale?: () => void;
}
const chosen = "bg-accent-subtle text-accent-text hover:bg-accent-subtle hover:text-accent-text";
/** The tools of the open plan, along the bottom of the canvas. */
export function FloorTools({
  plan,
  onChange,
  tool,
  onTool,
  opening,
  onOpening,
  furniture,
  onFurniture,
  brief,
  low,
  onList,
  onFloor,
  onTrace,
  onScale,
}: FloorToolsProps) {
  const words = useWords().floor;
  const [doors, setDoors] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const { trace } = plan;
  const button = (id: FloorTool, Icon: LucideIcon, shortcut: string) => (
    <BarButton label={words.tools[id]} shortcut={shortcut} active={tool === id} onClick={() => onTool(id)}>
      <Icon size={16} aria-hidden="true" />
      {!brief && words.short[id]}
    </BarButton>
  );
  const shows = (what: "names" | "sizes" | "measures", label: string) => (
    <DropdownMenuCheckboxItem
      checked={plan[what] !== false}
      onCheckedChange={(on) => onChange({ ...plan, [what]: on })}
    >
      {label}
    </DropdownMenuCheckboxItem>
  );
  return (
    <div
      role="toolbar"
      aria-label={words.plan}
      data-float=""
      className={cn(canvasBar, "absolute left-1/2 z-10 -translate-x-1/2", low ? "bottom-17.5" : "bottom-3")}
    >
      {button("select", MousePointer2, "V")}
      {button("wall", BrickWall, "W")}
      {button("room", SquareDashed, "A")}
      <Popover open={doors} onOpenChange={setDoors} side="top" align="center">
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-label={words.tools.opening}
              title={words.tools.opening}
              aria-pressed={tool === "opening"}
              className={cn(barTrigger, "min-w-8 justify-center gap-1", tool === "opening" && chosen)}
            >
              <DoorOpen size={16} aria-hidden="true" />
              {!brief && words.short.opening}
            </button>
          }
        />
        <PopoverContent aria-label={words.tools.opening} className="grid w-[336px] grid-cols-4 gap-1 p-2">
          {openingKinds.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={tool === "opening" && opening === kind}
              onClick={() => {
                onOpening(kind);
                onTool("opening");
                setDoors(false);
              }}
              className={cn(
                "flex min-w-0 flex-col items-center gap-1 rounded-control px-1 pt-2 pb-1.5 hover:bg-hover",
                tool === "opening" && opening === kind && chosen,
              )}
            >
              <span className="grid h-11 w-full place-items-center">
                <OpeningPicture kind={kind} />
              </span>
              <span className="w-full truncate text-center text-tiny">{words.openings[kind]}</span>
            </button>
          ))}
        </PopoverContent>
      </Popover>
      {button("measure", RulerDimensionLine, "U")}
      <BarDivider />
      <BarButton label={words.tools.furniture} active={furniture} onClick={onFurniture}>
        <Armchair size={16} aria-hidden="true" />
        {!brief && words.short.furniture}
      </BarButton>
      <BarDivider />
      <div role="group" aria-label={words.units} className="flex rounded-control bg-muted p-0.5">
        {(["m", "ft"] as const).map((unit) => (
          <button
            key={unit}
            type="button"
            aria-pressed={plan.unit === unit}
            aria-label={words.unit[unit]}
            title={words.unit[unit]}
            onClick={() => onChange({ ...plan, unit })}
            className={cn(
              "reach h-7 min-w-8 rounded-badge px-2 text-meta",
              plan.unit === unit
                ? "bg-segment font-medium shadow-segment"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {unit}
          </button>
        ))}
      </div>
      <DropdownMenu
        align="end"
        side="top"
        trigger={
          <button
            type="button"
            aria-label={words.options}
            title={words.options}
            className={cn(barTrigger, "w-8 justify-center px-0")}
          >
            <MoreHorizontal size={16} aria-hidden="true" />
          </button>
        }
      >
        <DropdownMenuSub label={words.countArea} icon={<Ruler size={15} />}>
          <DropdownMenuRadioGroup
            value={plan.area}
            onValueChange={(area) => onChange({ ...plan, area: area as FloorPlanData["area"] })}
          >
            <DropdownMenuRadioItem value="inside">{words.areas.inside}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="middle">{words.areas.middle}</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuSub>
        {shows("names", words.showNames)}
        {shows("sizes", words.showSizes)}
        {shows("measures", words.showMeasures)}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          icon={<RulerDimensionLine size={15} />}
          label={words.measureOutside}
          disabled={plan.corners.length < 2}
          onClick={() => {
            const lines = outside(plan);
            const ids = lines.map((l) => l.id);
            onChange({
              ...plan,
              measures: true,
              lines: [...plan.lines.filter((l) => !ids.includes(l.id)), ...lines],
            });
          }}
        >
          {words.measureOutside}
          <span className="block text-tiny text-muted-foreground">{words.lengthHint}</span>
        </DropdownMenuItem>
        {onList && (
          <DropdownMenuItem icon={<Sheet size={15} />} onClick={onList}>
            {plan.listId ? words.updateList : words.makeList}
          </DropdownMenuItem>
        )}
        {onFloor && (
          <DropdownMenuItem icon={<Layers size={15} />} onClick={onFloor}>
            {words.addFloor}
          </DropdownMenuItem>
        )}
        {trace && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={!trace.hidden}
              onCheckedChange={(on) => onChange({ ...plan, trace: { ...trace, hidden: !on } })}
            >
              {words.picture}
            </DropdownMenuCheckboxItem>
            {onScale && (
              <DropdownMenuItem icon={<Ruler size={15} />} onClick={onScale}>
                {words.scale}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem icon={<X size={15} />} onClick={() => onChange({ ...plan, trace: undefined })}>
              {words.removePicture}
            </DropdownMenuItem>
          </>
        )}
        {!trace && onTrace && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem icon={<Image size={15} />} onClick={() => file.current?.click()}>
              {words.trace}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenu>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const picture = e.target.files?.[0];
          if (picture) onTrace?.(picture);
          e.target.value = "";
        }}
      />
    </div>
  );
}
