import {
  Braces,
  Eraser,
  FileInput,
  Frame,
  GitBranch,
  Hand,
  Highlighter,
  House,
  Image,
  Kanban,
  LayoutTemplate,
  type LucideIcon,
  Map as MapIcon,
  MessageCircle,
  MessagesSquare,
  MousePointer2,
  MoveUpRight,
  StickyNote as NoteIcon,
  PencilRuler,
  PenLine,
  Play,
  Plus,
  Redo2,
  Shapes,
  SmilePlus,
  SquarePen,
  Table2,
  Type,
  Undo2,
  Users,
  Workflow,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import {
  type CanvasColor,
  type CanvasLook,
  type CanvasShapeKind,
  canvasColors,
  type StickyColor,
  stickyColors,
} from "#lib/canvas";
import { useCanvasGround } from "#lib/canvas-context";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";
import { BarButton, BarDivider } from "./canvas-bar";
import { ShapeGlyph, ShapeGrid } from "./canvas-shape";

export type CanvasTool =
  | "select"
  | "hand"
  | "sticky"
  | "shape"
  | "text"
  | "pen"
  | "marker"
  | "eraser"
  | "link"
  | "frame"
  | "stamp"
  | "pin"
  | "mind"
  | "kanban"
  | "grid"
  | "code"
  | "wall"
  | "room"
  | "opening"
  | "measure"
  | "scale";
/** What the tools remember: the next note, shape, pen and stamp. */
export interface CanvasKit {
  sticky: StickyColor;
  shape: CanvasShapeKind;
  pen: CanvasColor;
  marker: CanvasColor;
  penSize: number;
  stamp: string;
}
/** Something to start from, with a small picture of it. */
export interface CanvasTemplate {
  id: string;
  name: string;
  picture: ReactNode;
}
export interface CanvasToolsProps {
  /** What the person may do. "comment" leaves Select, Move around, Stamps and Comment, "read" only the first two. */
  can: "read" | "comment" | "edit";
  tool: CanvasTool;
  setTool: (tool: CanvasTool) => void;
  kit: CanvasKit;
  setKit: (change: Partial<CanvasKit>) => void;
  /** Whether the icon library is open. */
  icons: boolean;
  onIcons: () => void;
  templates: CanvasTemplate[];
  /** Floor plans to start from. */
  plans: CanvasTemplate[];
  /** A floor plan is open, so its own tools show. */
  planOpen?: boolean;
  onTemplate: (id: string) => void;
  /** Gets a diagram written as text: arrows, a Mermaid flowchart, or an indented list. */
  onDraw: (text: string) => void;
  /** Draws the text small, before it is added. Null when nothing can be drawn from it. */
  preview?: (text: string) => ReactNode;
  onImage: () => void;
  /** Opens the ItemPicker. */
  onItem: () => void;
  /** The panel that is open when the tools appear. */
  defaultOpen?: ToolPanel;
  className?: string;
}
export type ToolPanel = "sticky" | "shape" | "pen" | "floor" | "draw" | "templates" | "stamp" | "more";

export const stamps = [
  "👍",
  "❤️",
  "🎉",
  "👀",
  "🔥",
  "⭐",
  "✅",
  "❌",
  "❓",
  "💡",
  "🙏",
  "😀",
  "🤔",
  "😮",
  "🚀",
  "🪔",
];
const line = 1.8;
const chosen = "bg-accent-subtle text-accent-text hover:bg-accent-subtle hover:text-accent-text";
const inks = canvasColors.filter((c) => c !== "none" && c !== "paper");
/** A line in a panel of the tools. */
const row =
  "flex h-9 items-center gap-2.5 rounded-control px-2.5 text-left transition-colors duration-fast hover:bg-hover pointer-coarse:h-11";

/** Four drawn icons inside, so the button says what it opens. */
const IconsMark = () => (
  <span className="grid grid-cols-2 gap-[2px]" aria-hidden="true">
    {(["marigold", "blue", "violet", "green"] as const).map((color) => (
      <span key={color} className="size-2.5 rounded-tick" style={{ background: `var(--cv-${color}-line)` }} />
    ))}
  </span>
);

/** What can be put on a canvas, in a bar along its left edge. */
export function CanvasTools({
  can,
  tool,
  setTool,
  kit,
  setKit,
  icons,
  onIcons,
  templates,
  plans,
  planOpen,
  onTemplate,
  onDraw,
  preview,
  onImage,
  onItem,
  defaultOpen,
  className,
}: CanvasToolsProps) {
  const words = useWords().canvas;
  const names = words.tools;
  const [open, setOpen] = useState<ToolPanel | null>(defaultOpen ?? null);
  const take = (next: CanvasTool, change?: Partial<CanvasKit>) => {
    if (change) setKit(change);
    setTool(next);
    setOpen(null);
  };
  const button = (id: keyof typeof names & CanvasTool, Icon: LucideIcon, shortcut?: string) => (
    <BarButton
      key={id}
      side="right"
      label={names[id]}
      shortcut={shortcut}
      active={tool === id}
      className="size-9"
      onClick={() => take(id)}
    >
      <Icon size={18} strokeWidth={line} aria-hidden="true" />
    </BarButton>
  );
  const panel = (id: ToolPanel) => ({
    open: open === id,
    onOpenChange: (on: boolean) => setOpen(on ? id : null),
  });
  const inking = tool === "pen" || tool === "marker" || tool === "eraser";
  const PenIcon = tool === "marker" ? Highlighter : tool === "eraser" ? Eraser : PenLine;
  const ink = tool === "marker" ? kit.marker : kit.pen;
  const looking = (
    <>
      {button("select", MousePointer2, "V")}
      {button("hand", Hand, "H")}
    </>
  );
  const talking = (
    <>
      <Flyout
        label={names.stamp}
        active={tool === "stamp"}
        width="w-auto"
        icon={<SmilePlus size={18} strokeWidth={line} />}
        {...panel("stamp")}
      >
        <div className="grid grid-cols-4 gap-1">
          {stamps.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={emoji}
              onClick={() => take("stamp", { stamp: emoji })}
              className="grid size-10 place-items-center rounded-control text-title transition-transform duration-fast hover:scale-115 hover:bg-hover"
            >
              {emoji}
            </button>
          ))}
        </div>
      </Flyout>
      {button("pin", MessageCircle, "C")}
    </>
  );
  return (
    <div
      role="toolbar"
      aria-label={words.canvasTools}
      aria-orientation="vertical"
      className={cn(
        "absolute top-[clamp(50%,340px,calc(100%-288px))] left-3 z-10 flex -translate-y-1/2 flex-col items-center rounded-overlay border border-border bg-popover p-1 text-ui shadow-overlay max-md:top-1/2",
        className,
      )}
    >
      {looking}
      {can === "comment" && (
        <>
          <BarDivider flat />
          {talking}
        </>
      )}
      {can === "edit" && (
        <>
          <BarDivider flat />
          <Flyout
            label={names.sticky}
            shortcut="N"
            active={tool === "sticky"}
            width="w-auto"
            icon={
              <NoteIcon
                size={18}
                strokeWidth={line}
                fill={`var(--sticky-${kit.sticky})`}
                className="text-foreground"
              />
            }
            {...panel("sticky")}
          >
            <div className="grid grid-cols-4 gap-1.5">
              {stickyColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={words.colours[color]}
                  title={words.colours[color]}
                  aria-pressed={color === kit.sticky}
                  onClick={() => take("sticky", { sticky: color })}
                  className={cn(
                    "size-11 rounded-tick shadow-segment transition-transform duration-fast hover:-translate-y-0.5 hover:rotate-2",
                    color === kit.sticky && "ring-2 ring-ring ring-offset-2 ring-offset-popover",
                  )}
                  style={{ background: `var(--sticky-${color})` }}
                />
              ))}
            </div>
            <p className="mt-2 max-w-52 text-meta text-muted-foreground">{words.pasteLines}</p>
          </Flyout>
          <Flyout
            label={names.shape}
            shortcut={words.shapeKeys}
            active={tool === "shape"}
            icon={
              tool === "shape" ? (
                <ShapeGlyph kind={kit.shape} size={21} />
              ) : (
                <Shapes size={18} strokeWidth={line} />
              )
            }
            {...panel("shape")}
          >
            <ShapeGrid value={kit.shape} onPick={(shape) => take("shape", { shape })} />
          </Flyout>
          {button("text", Type, "T")}
          {button("link", MoveUpRight, "L")}
          <Flyout
            label={names.pen}
            shortcut="P"
            active={inking}
            width="w-auto"
            icon={<PenIcon size={18} strokeWidth={line} />}
            {...panel("pen")}
          >
            <div className="flex gap-1">
              {(
                [
                  ["pen", PenLine],
                  ["marker", Highlighter],
                  ["eraser", Eraser],
                ] as const
              ).map(([id, Icon]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={tool === id}
                  onClick={() => (id === "eraser" ? take(id) : setTool(id))}
                  className={cn(
                    "reach flex h-8 items-center gap-1.5 rounded-control px-2.5 hover:bg-hover",
                    tool === id && chosen,
                  )}
                >
                  <Icon size={15} aria-hidden="true" />
                  {names[id]}
                </button>
              ))}
            </div>
            <div className="mt-2.5 flex gap-1">
              {inks.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={words.colours[color]}
                  title={words.colours[color]}
                  aria-pressed={ink === color}
                  onClick={() =>
                    tool === "marker" ? take("marker", { marker: color }) : take("pen", { pen: color })
                  }
                  className={cn(
                    "reach grid size-7 place-items-center rounded-full",
                    ink === color && "ring-2 ring-ring",
                  )}
                >
                  <span className="size-5 rounded-full" style={{ background: `var(--cv-${color}-line)` }} />
                </button>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-1">
              {[1.5, 3, 5, 9].map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-label={words.penWidth(size)}
                  aria-pressed={kit.penSize === size}
                  onClick={() => setKit({ penSize: size })}
                  className={cn(
                    "grid h-8 flex-1 place-items-center rounded-control hover:bg-hover",
                    kit.penSize === size && chosen,
                  )}
                >
                  <span className="w-7 rounded-full bg-foreground" style={{ height: size }} />
                </button>
              ))}
            </div>
          </Flyout>
          <BarButton
            side="right"
            label={words.icons}
            shortcut="I"
            active={icons}
            className="size-9"
            onClick={onIcons}
          >
            <IconsMark />
          </BarButton>
          {button("frame", Frame, "F")}
          <Flyout
            label={words.floorPlan}
            active={planOpen}
            width="w-[300px]"
            icon={<House size={18} strokeWidth={line} />}
            {...panel("floor")}
          >
            <Tiles
              list={plans}
              columns="grid-cols-2"
              onPick={(id) => {
                onTemplate(id);
                setOpen(null);
              }}
            />
          </Flyout>
          <BarDivider flat />
          <Flyout
            label={words.drawText}
            width="w-[380px]"
            icon={<Workflow size={18} strokeWidth={line} />}
            {...panel("draw")}
          >
            <DrawText
              preview={preview}
              onDraw={(text) => {
                onDraw(text);
                setOpen(null);
              }}
            />
          </Flyout>
          <Flyout
            label={words.templates}
            width="w-[440px]"
            icon={<LayoutTemplate size={18} strokeWidth={line} />}
            {...panel("templates")}
          >
            <Tiles
              list={templates}
              columns="grid-cols-3"
              onPick={(id) => {
                onTemplate(id);
                setOpen(null);
              }}
            />
          </Flyout>
          {talking}
          <Flyout
            label={words.moreToAdd}
            active={["mind", "kanban", "grid", "code"].includes(tool)}
            width="w-56"
            icon={<Plus size={19} strokeWidth={line} />}
            {...panel("more")}
          >
            <div className="-m-1.5 grid">
              {(
                [
                  ["mind", GitBranch, "M"],
                  ["kanban", Kanban, ""],
                  ["grid", Table2, ""],
                  ["code", Braces, ""],
                ] as const
              ).map(([id, Icon, key]) => (
                <button key={id} type="button" onClick={() => take(id)} className={row}>
                  <Icon size={16} className="text-muted-foreground" aria-hidden="true" />
                  {names[id]}
                  <span className="ml-auto text-meta text-muted-foreground">{key}</span>
                </button>
              ))}
              {(
                [
                  [words.image, Image, onImage],
                  [words.fromApp, FileInput, onItem],
                ] as const
              ).map(([name, Icon, run]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setOpen(null);
                    run();
                  }}
                  className={row}
                >
                  <Icon size={16} className="text-muted-foreground" aria-hidden="true" />
                  {name}
                </button>
              ))}
            </div>
          </Flyout>
        </>
      )}
    </div>
  );
}

interface FlyoutProps {
  label: string;
  shortcut?: string;
  active?: boolean;
  icon: ReactNode;
  width?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}
/** A tool with a panel beside it. */
function Flyout({
  label,
  shortcut,
  active,
  icon,
  width = "w-72",
  open,
  onOpenChange,
  children,
}: FlyoutProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange} side="right" align="start">
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={label}
            title={shortcut ? `${label} (${shortcut})` : label}
            aria-pressed={active}
            className={cn(
              "reach grid size-9 place-items-center rounded-control text-muted-foreground transition-colors duration-fast hover:bg-hover hover:text-foreground",
              active && chosen,
            )}
          >
            {icon}
          </button>
        }
      />
      <PopoverContent
        aria-label={label}
        className={cn("max-h-[min(70vh,620px)] max-w-none min-w-0 overflow-y-auto p-3", width)}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
function Tiles({
  list,
  columns,
  onPick,
}: {
  list: CanvasTemplate[];
  columns: string;
  onPick: (id: string) => void;
}) {
  return (
    <div className={cn("grid gap-2", columns)}>
      {list.map((t) => (
        <button key={t.id} type="button" onClick={() => onPick(t.id)} className="group/card text-left">
          <span
            aria-hidden="true"
            className="block h-20 overflow-hidden rounded-control border border-border bg-canvas-ground transition-colors duration-fast group-hover/card:border-ring"
          >
            {t.picture}
          </span>
          <span className="mt-1 block truncate text-meta">{t.name}</span>
        </button>
      ))}
    </div>
  );
}
function DrawText({
  preview,
  onDraw,
}: {
  preview?: (text: string) => ReactNode;
  onDraw: (text: string) => void;
}) {
  const words = useWords().canvas;
  const [text, setText] = useState<string>(words.drawExample);
  const drawn = preview?.(text);
  const empty = preview ? !drawn : !text.trim();
  return (
    <div className="grid gap-2.5">
      <p className="text-muted-foreground">{words.drawHint}</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        spellCheck={false}
        aria-label={words.diagramText}
        className="w-full resize-y rounded-control border border-input bg-surface p-2.5 font-mono text-mono"
      />
      {preview && (
        <div className="h-44 overflow-hidden rounded-control border border-border bg-canvas-ground">
          {drawn || <p className="grid h-full place-items-center text-muted-foreground">{words.drawHere}</p>}
        </div>
      )}
      <button
        type="button"
        disabled={empty}
        onClick={() => onDraw(text)}
        className="h-9 rounded-control bg-primary font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
      >
        {words.addDiagram}
      </button>
    </div>
  );
}

const corner =
  "absolute z-10 flex items-center rounded-overlay border border-border bg-popover p-0.5 text-ui shadow-overlay";
/** A bar in a corner of the canvas. */
export function CanvasCorner({
  at,
  label,
  children,
}: {
  at: "top-left" | "top-right" | "bottom-right";
  label: string;
  children: ReactNode;
}) {
  const place = {
    "top-left": "top-3 left-3",
    "top-right": "top-3 right-3",
    "bottom-right": "right-3 bottom-3",
  }[at];
  return (
    <div role="group" aria-label={label} className={cn(corner, place)}>
      {children}
    </div>
  );
}
/** The step back and the step forward. Left out: there is none. */
export function CanvasHistory({ onUndo, onRedo }: { onUndo?: () => void; onRedo?: () => void }) {
  const words = useWords().canvas;
  return (
    <CanvasCorner at="top-left" label={words.history}>
      <BarButton side="bottom" label={words.undo} shortcut="Mod+Z" disabled={!onUndo} onClick={onUndo}>
        <Undo2 size={16} aria-hidden="true" />
      </BarButton>
      <BarButton side="bottom" label={words.redo} shortcut="Shift+Mod+Z" disabled={!onRedo} onClick={onRedo}>
        <Redo2 size={16} aria-hidden="true" />
      </BarButton>
    </CanvasCorner>
  );
}
export interface CanvasOptionsProps {
  look: CanvasLook;
  /** Without it the style can't be changed, for somebody who may only look or comment. */
  onLook?: (look: CanvasLook) => void;
  /** How many comments are open. */
  comments?: number;
  /** Whether their panel shows. */
  talking?: boolean;
  onComments: () => void;
  onPresent: () => void;
  /** Buttons between the style and the comments, such as a timer. */
  children?: ReactNode;
  /** The button at the end, with the rest of the options. */
  more?: ReactNode;
}
/** How the canvas is drawn, and what can be done with all of it. */
export function CanvasOptions({
  look,
  onLook,
  comments = 0,
  talking = false,
  onComments,
  onPresent,
  children,
  more,
}: CanvasOptionsProps) {
  const words = useWords().canvas;
  return (
    <CanvasCorner at="top-right" label={words.options}>
      {onLook && (
        <div
          role="radiogroup"
          aria-label={words.drawingStyle}
          className="mr-1 flex rounded-control bg-muted p-0.5"
        >
          {(
            [
              ["clean", PencilRuler],
              ["sketch", SquarePen],
            ] as const
          ).map(([id, Icon]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={look === id}
              onClick={() => onLook(id)}
              className={cn(
                "reach flex h-7 items-center gap-1.5 rounded-badge px-2 text-meta transition-colors duration-fast",
                look === id
                  ? "bg-segment font-medium text-foreground shadow-segment"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon size={13} aria-hidden="true" />
              <span className="max-md:sr-only">{words.looks[id]}</span>
            </button>
          ))}
        </div>
      )}
      {children}
      {onLook && <BarDivider />}
      <BarButton
        side="bottom"
        label={words.comments}
        shortcut="Shift+C"
        active={talking}
        onClick={onComments}
      >
        <MessagesSquare size={16} aria-hidden="true" />
        {comments > 0 && <span className="min-w-3 text-meta font-medium tabular-nums">{comments}</span>}
      </BarButton>
      <BarButton side="bottom" label={words.present} onClick={onPresent}>
        <Play size={16} aria-hidden="true" />
      </BarButton>
      {more}
    </CanvasCorner>
  );
}
export interface CanvasZoomProps {
  onZoom: (how: "in" | "out" | "fit" | "one") => void;
  /** Whether the small map shows. */
  map?: boolean;
  onMap?: () => void;
  /** Whether the pointers of the others show. */
  others?: boolean;
  onOthers?: () => void;
}
/** How large the canvas is shown. */
export function CanvasZoom({ onZoom, map = false, onMap, others = false, onOthers }: CanvasZoomProps) {
  const words = useWords().canvas;
  const { zoom } = useCanvasGround();
  const text =
    "reach h-8 rounded-control text-meta text-muted-foreground transition-colors duration-fast hover:bg-hover hover:text-foreground";
  return (
    <CanvasCorner at="bottom-right" label={words.zoom}>
      {onMap && (
        <BarButton label={map ? words.hideMap : words.showMap} active={map} onClick={onMap}>
          <MapIcon size={15} aria-hidden="true" />
        </BarButton>
      )}
      {onOthers && (
        <BarButton label={others ? words.hideOthers : words.showOthers} active={others} onClick={onOthers}>
          <Users size={15} aria-hidden="true" />
        </BarButton>
      )}
      <BarButton label={words.zoomOut} onClick={() => onZoom("out")}>
        <span className="text-heading leading-none font-normal">−</span>
      </BarButton>
      <button
        type="button"
        title={words.realSize}
        onClick={() => onZoom("one")}
        className={cn(text, "w-12 tabular-nums")}
      >
        {Math.round(zoom * 100)}%
      </button>
      <BarButton label={words.zoomIn} onClick={() => onZoom("in")}>
        <span className="text-heading leading-none font-normal">+</span>
      </BarButton>
      <button type="button" title={words.showAll} onClick={() => onZoom("fit")} className={cn(text, "px-2")}>
        {words.fit}
      </button>
    </CanvasCorner>
  );
}
