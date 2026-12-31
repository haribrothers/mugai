import {
  ALargeSmall,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ArrowDownToLine,
  ArrowUpToLine,
  Bold,
  Captions,
  CaptionsOff,
  ChevronDown,
  Copy,
  FlipHorizontal2,
  Frame,
  Group,
  Italic,
  LayoutGrid,
  Link2,
  Lock,
  LockOpen,
  MoreHorizontal,
  PenTool,
  Play,
  RotateCw,
  Scaling,
  Shapes,
  Sparkles,
  SquareCheckBig,
  Strikethrough,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignStart,
  Trash2,
  Underline,
  Ungroup,
  Unlink2,
  Workflow,
} from "lucide-react";
import { type FocusEvent, type KeyboardEvent, type ReactElement, useState } from "react";
import {
  type CanvasColor,
  type CanvasLook,
  type CanvasShapeKind,
  canvasColors,
  fitText,
  type StickyColor,
  shared,
  stickyColors,
  type TextStyles,
  type WordFormat,
} from "#lib/canvas";
import { codeLanguages } from "#lib/highlight";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub } from "#ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";
import {
  BarButton,
  BarDivider,
  BarMenu,
  barTrigger,
  canvasBar,
  LookMenu,
  SizeField,
  Swatches,
  type TextResize,
} from "./canvas-bar";
import { ShapeGrid } from "./canvas-shape";
import { inkOnCanvas, inkOnPaper } from "./canvas-text";
import { Glyph, iconId, readIcon } from "./glyph";
import { IconPicker } from "./icon-picker";

export type LineUp = "left" | "center" | "right" | "top" | "middle" | "bottom" | "across" | "down";
/** What the bar can ask the canvas to do. Each acts on everything that is picked. */
export interface SelectionActs {
  patchAll: (data: Record<string, unknown>) => void;
  /** Text size: one step, or a set size. "auto" lets a note's words fit the paper. */
  resize: (how: TextResize) => void;
  /** An exact size from "Size". What is left out stays. */
  measure: (size: { w?: number; h?: number }) => void;
  look: (look: CanvasLook | undefined) => void;
  format: (kind: WordFormat) => void;
  align: (to: LineUp) => void;
  labels: (show: boolean) => void;
  grid: () => void;
  layered: () => void;
  group: () => void;
  ungroup: () => void;
  lock: (on: boolean) => void;
  order: (to: "front" | "back") => void;
  duplicate: () => void;
  copy: () => void;
  remove: () => void;
  frame: () => void;
  issues: () => void;
  link: () => void;
  present: () => void;
  /** Sorts notes by what they are about. Only shows when it is given. */
  themes?: () => void;
  /** For furniture on a floor plan. */
  turn?: () => void;
  mirror?: () => void;
}
/** What the bar reads from a picked thing. */
export interface PickedThing extends TextStyles {
  type: string;
  w?: number;
  h?: number;
  text?: string;
  color?: StickyColor;
  shape?: CanvasShapeKind;
  fill?: CanvasColor;
  tint?: CanvasColor;
  icon?: string;
  bare?: boolean;
  root?: boolean;
  lang?: string;
  weight?: 1 | 2 | 4;
  dash?: boolean;
  look?: CanvasLook;
  locked?: boolean;
  /** The group it is in. */
  group?: string;
  /** The item in the workspace that it is connected to. */
  linkId?: string;
}
export interface SelectionBarProps {
  /** The things that are picked. Nothing picked shows nothing. */
  picked: PickedThing[];
  acts: SelectionActs;
  /** While something is dragged, drawn, resized or written in. */
  hidden?: boolean;
  /** What the canvas itself is drawn like. Default: clean. */
  canvas?: CanvasLook;
}

const sketchable = new Set(["sticky", "shape", "text", "frame", "icon", "mind", "grid", "kanban"]);
const linkable = new Set(["sticky", "shape", "icon", "image", "text", "code", "piece"]);
/** Things that keep the size somebody gives them. The others are as big as what is in them. */
const sizable = new Set(["sticky", "shape", "text", "frame", "icon", "image", "ink", "stamp", "code"]);
const noHeight = new Set(["text", "code"]);
const usual: Record<string, number> = {
  shape: 15,
  text: 20,
  icon: 12.5,
  mind: 14,
  frame: 13,
  kanban: 13,
  grid: 13.5,
  code: 12.5,
  item: 13,
};

/** The size a thing's words have now, or null when it has none. */
function wordsSize(x: PickedThing, addNote: string): number | null {
  if (x.type === "icon" && x.bare) return null;
  if (x.size) return x.size;
  if (x.type === "sticky") return fitText(x.text || addNote, (x.w ?? 160) - 28, (x.h ?? 160) - 38);
  if (x.type === "mind" && x.root) return 19;
  return usual[x.type] ?? null;
}

/** What can be done to the picked things. It only shows what works for all of them. */
export function SelectionBar({ picked, acts, hidden, canvas = "clean" }: SelectionBarProps) {
  const words = useWords().canvas;
  const [shapes, setShapes] = useState(false);
  const first = picked[0];
  if (!first || hidden || (picked.length === 1 && first.type === "pin")) return null;
  const types = new Set(picked.map((x) => x.type));
  const only = (type: string) => types.size === 1 && types.has(type);
  const many = picked.length > 1;
  const icons = picked.filter((x) => x.type === "icon");
  const labelled = icons.some((x) => !x.bare);
  const sizes = picked.flatMap((x) => {
    const size = wordsSize(x, words.addNote);
    // Parts of a text can have a size of their own, and then there is no one number to show.
    return size === null ? [] : [size, ...(x.runs?.flat().flatMap((r) => r.size ?? []) ?? [])];
  });
  const looks = picked.filter((x) => sketchable.has(x.type) && !x.bare).map((x) => x.look ?? "canvas");
  const patch = acts.patchAll;
  if (picked.every((x) => x.locked))
    return (
      <div className={canvasBar} role="toolbar" aria-label={words.selection}>
        <BarButton label={words.unlock} onClick={() => acts.lock(false)}>
          <LockOpen size={15} aria-hidden="true" />
          {words.unlock}
        </BarButton>
      </div>
    );
  return (
    <div className={canvasBar} role="toolbar" aria-label={words.selection}>
      {only("sticky") && (
        <Swatches
          label={words.paper}
          kind="sticky"
          value={first.color ?? "yellow"}
          list={stickyColors}
          onPick={(color) => patch({ color })}
        />
      )}
      {only("shape") && (
        <>
          <Popover open={shapes} onOpenChange={setShapes} side="top">
            <PopoverTrigger
              render={
                <button
                  type="button"
                  aria-label={words.changeShape}
                  title={words.changeShape}
                  className={cn(barTrigger, "w-8 justify-center px-0")}
                >
                  <Shapes size={15} aria-hidden="true" />
                </button>
              }
            />
            <PopoverContent aria-label={words.tools.shape} className="max-h-80 w-72 overflow-y-auto p-3">
              <ShapeGrid
                value={first.shape}
                onPick={(shape) => {
                  patch({ shape });
                  setShapes(false);
                }}
              />
            </PopoverContent>
          </Popover>
          <Swatches
            label={words.fill}
            value={first.fill ?? "paper"}
            list={canvasColors}
            onPick={(fill) => patch({ fill })}
          />
          <BarMenu
            label={words.outline}
            icon={<PenTool size={15} aria-hidden="true" />}
            options={[
              ...([1, 2, 4] as const).map((n) => ({
                id: String(n),
                name: words.weights[n],
                on: (first.weight ?? 2) === n,
                run: () => patch({ weight: n }),
              })),
              { id: "dash", name: words.dashed, on: !!first.dash, run: () => patch({ dash: !first.dash }) },
            ]}
          />
        </>
      )}
      {only("icon") && !many && <IconSwap value={first.icon ?? ""} onPick={(icon) => patch({ icon })} />}
      {icons.length > 0 && (
        <BarButton
          label={labelled ? words.hideLabels(icons.length) : words.showLabels(icons.length)}
          onClick={() => acts.labels(!labelled)}
        >
          {labelled ? (
            <CaptionsOff size={16} aria-hidden="true" />
          ) : (
            <Captions size={16} aria-hidden="true" />
          )}
        </BarButton>
      )}
      {only("mind") && (
        <Swatches
          label={words.colour}
          value={first.tint ?? "paper"}
          list={canvasColors.filter((c) => c !== "none")}
          onPick={(tint) => patch({ tint })}
        />
      )}
      {only("frame") && (
        <>
          <Swatches
            label={words.background}
            value={first.fill ?? "paper"}
            list={canvasColors.filter((c) => c !== "none" && c !== "ink")}
            onPick={(fill) => patch({ fill })}
          />
          <BarButton label={words.presentHere} onClick={acts.present}>
            <Play size={15} aria-hidden="true" />
          </BarButton>
        </>
      )}
      {only("piece") && acts.turn && acts.mirror && (
        <>
          <BarButton label={words.turn} shortcut="R" onClick={acts.turn}>
            <RotateCw size={15} aria-hidden="true" />
          </BarButton>
          <BarButton label={words.mirror} shortcut="F" onClick={acts.mirror}>
            <FlipHorizontal2 size={15} aria-hidden="true" />
          </BarButton>
        </>
      )}
      {only("code") && !many && (
        <DropdownMenu
          trigger={
            <button type="button" className={cn(barTrigger, "px-2")}>
              {first.lang || words.language}
            </button>
          }
        >
          {codeLanguages.map((lang) => (
            <DropdownMenuItem key={lang} onClick={() => patch({ lang })}>
              {lang}
            </DropdownMenuItem>
          ))}
        </DropdownMenu>
      )}
      {sizes.length > 0 && (
        <SizeField
          value={shared(sizes)}
          auto={types.has("sticky") ? picked.every((x) => x.type !== "sticky" || !x.size) : undefined}
          onChange={acts.resize}
        />
      )}
      {picked.every((x) => ["sticky", "shape", "text"].includes(x.type)) && (
        <TextMenu
          picked={picked}
          open={only("text")}
          paper={
            only("sticky")
              ? "light"
              : only("shape") && picked.every((x) => x.fill === "ink")
                ? "flip"
                : undefined
          }
          acts={acts}
        />
      )}
      {looks.length > 0 && <LookMenu value={shared(looks)} canvas={canvas} onPick={acts.look} />}
      {many && (
        <>
          <BarDivider />
          <LineUpMenu count={picked.length} onPick={acts.align} />
          <BarButton label={words.tidy} onClick={acts.grid}>
            <LayoutGrid size={15} aria-hidden="true" />
          </BarButton>
          <BarButton label={words.arrange} onClick={acts.layered}>
            <Workflow size={15} aria-hidden="true" />
          </BarButton>
          {picked.some((x) => x.group) ? (
            <BarButton label={words.ungroup} shortcut="Shift+Mod+G" onClick={acts.ungroup}>
              <Ungroup size={15} aria-hidden="true" />
            </BarButton>
          ) : (
            <BarButton label={words.group} shortcut="Mod+G" onClick={acts.group}>
              <Group size={15} aria-hidden="true" />
            </BarButton>
          )}
        </>
      )}
      {acts.themes && picked.filter((x) => x.type === "sticky" && x.text?.trim()).length > 2 && (
        <BarButton label={words.themes} onClick={acts.themes}>
          <Sparkles size={15} aria-hidden="true" />
        </BarButton>
      )}
      {(types.has("sticky") || types.has("shape")) && (
        <BarButton label={many ? words.makeIssues : words.makeIssue} onClick={acts.issues}>
          <SquareCheckBig size={15} aria-hidden="true" />
        </BarButton>
      )}
      {!many && linkable.has(first.type) && (
        <BarButton
          label={first.linkId ? words.disconnect : words.connect}
          active={first.linkId ? true : undefined}
          onClick={first.linkId ? () => patch({ linkId: undefined }) : acts.link}
        >
          {first.linkId ? <Unlink2 size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
        </BarButton>
      )}
      <BarDivider />
      <DropdownMenu
        align="end"
        trigger={
          <button
            type="button"
            aria-label={words.more}
            title={words.more}
            className={cn(barTrigger, "w-8 justify-center px-0")}
          >
            <MoreHorizontal size={16} aria-hidden="true" />
          </button>
        }
      >
        <SelectionMenu picked={picked} acts={acts} />
      </DropdownMenu>
    </div>
  );
}

const edges = [
  ["left", AlignStartVertical],
  ["center", AlignCenterVertical],
  ["right", AlignEndVertical],
  ["top", AlignStartHorizontal],
  ["middle", AlignCenterHorizontal],
  ["bottom", AlignEndHorizontal],
] as const;
function LineUpMenu({ count, onPick }: { count: number; onPick: (to: LineUp) => void }) {
  const words = useWords().canvas;
  return (
    <DropdownMenu
      trigger={
        <button
          type="button"
          aria-label={words.lineUp}
          title={words.lineUp}
          className={cn(barTrigger, "w-8 justify-center px-0")}
        >
          <AlignCenterVertical size={15} aria-hidden="true" />
        </button>
      }
    >
      {edges.map(([to, Icon]) => (
        <DropdownMenuItem key={to} icon={<Icon size={15} />} onClick={() => onPick(to)}>
          {words.edges[to]}
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem
        icon={<AlignHorizontalDistributeCenter size={15} />}
        disabled={count < 3}
        onClick={() => onPick("across")}
      >
        {words.edges.across}
      </DropdownMenuItem>
      <DropdownMenuItem
        icon={<AlignVerticalDistributeCenter size={15} />}
        disabled={count < 3}
        onClick={() => onPick("down")}
      >
        {words.edges.down}
      </DropdownMenuItem>
    </DropdownMenu>
  );
}

const formats: [WordFormat, string, typeof Bold][] = [
  ["bold", "Mod+B", Bold],
  ["italic", "Mod+I", Italic],
  ["underline", "Mod+U", Underline],
  ["strike", "Shift+Mod+S", Strikethrough],
];
const inks = canvasColors.filter((c) => c !== "none" && c !== "paper").toReversed();
/** The look of all the words in the picked things. Text shows it in the bar; a note or a shape keeps it behind one button. */
function TextMenu({
  picked,
  open,
  paper,
  acts,
}: {
  picked: PickedThing[];
  open: boolean;
  paper?: "light" | "flip";
  acts: SelectionActs;
}) {
  const words = useWords().canvas;
  const [shown, setShown] = useState(false);
  const ink = shared(picked.map((x) => x.ink ?? "ink")) ?? "ink";
  const align = shared(picked.map((x) => x.align ?? "auto"));
  const marks: ReactElement[] = formats.map(([kind, keys, Icon]) => (
    <BarButton
      key={kind}
      label={words.formats[kind]}
      shortcut={keys}
      active={picked.every((x) => x[kind])}
      onClick={() => acts.format(kind)}
    >
      <Icon size={15} aria-hidden="true" />
    </BarButton>
  ));
  const sides = (
    [
      ["left", TextAlignStart],
      ["center", TextAlignCenter],
      ["right", TextAlignEnd],
    ] as const
  ).map(([id, Icon]) => ({
    id,
    name: words.sides[id],
    icon: <Icon size={open ? 14 : 15} aria-hidden="true" />,
    on: align === id,
    run: () => acts.patchAll({ align: id }),
  }));
  if (open) {
    const Side = align === "center" ? TextAlignCenter : align === "right" ? TextAlignEnd : TextAlignStart;
    return (
      <>
        {marks}
        <Swatches
          label={words.textColour}
          kind="line"
          value={ink}
          list={inks}
          onPick={(k) => acts.patchAll({ ink: k === "ink" ? undefined : k })}
        />
        <BarMenu label={words.alignment} icon={<Side size={15} aria-hidden="true" />} options={sides} />
      </>
    );
  }
  const tone = paper ? inkOnPaper : inkOnCanvas;
  return (
    <Popover open={shown} onOpenChange={setShown} side="top" align="center">
      <PopoverTrigger
        render={
          <button type="button" aria-label={words.textStyle} title={words.textStyle} className={barTrigger}>
            <ALargeSmall size={17} aria-hidden="true" />
            <ChevronDown size={11} aria-hidden="true" />
          </button>
        }
      />
      <PopoverContent aria-label={words.textStyle} className="w-auto min-w-0 p-2">
        <div className="flex items-center gap-0.5">
          {marks}
          <BarDivider />
          {sides.map((side) => (
            <BarButton
              key={side.id}
              label={words.named(words.alignment, side.name)}
              active={side.on}
              onClick={side.run}
            >
              {side.icon}
            </BarButton>
          ))}
        </div>
        <div
          role="group"
          aria-label={words.textColour}
          data-inks={paper}
          className="mt-1.5 flex gap-0.5 border-t border-border pt-2"
        >
          {inks.map((k) => (
            <button
              key={k}
              type="button"
              aria-label={k === "ink" ? words.plain : words.colours[k]}
              title={k === "ink" ? words.plain : words.colours[k]}
              aria-pressed={ink === k}
              onClick={() => acts.patchAll({ ink: k === "ink" ? undefined : k })}
              className="grid size-7 place-items-center rounded-full transition-transform duration-fast hover:scale-110"
            >
              <span
                className={cn(
                  "size-[18px] rounded-full border border-foreground/25",
                  ink === k && "ring-2 ring-ring ring-offset-2 ring-offset-popover",
                )}
                style={{ background: k === "ink" ? "var(--cv-paper-ink)" : tone(k) }}
              />
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Another icon in the same place. The name and the lines stay. */
function IconSwap({ value, onPick }: { value: string; onPick: (icon: string) => void }) {
  const words = useWords().canvas;
  const drawn = readIcon(value);
  return (
    <>
      <IconPicker value={value} onPick={(icon) => icon && onPick(icon)}>
        <button type="button" title={words.changeIcon} className={cn(barTrigger, "gap-1.5")}>
          {value && <Glyph icon={value} size={17} />}
          {words.change}
        </button>
      </IconPicker>
      {drawn && (
        <Swatches
          label={words.colour}
          kind="line"
          value={drawn.tint as CanvasColor}
          list={inks}
          onPick={(tint) => onPick(iconId(drawn.name, tint as Parameters<typeof iconId>[1]))}
        />
      )}
    </>
  );
}

/** The rest of what can be done. The same lines stand in the menu of the right mouse button. */
export function SelectionMenu({ picked, acts }: { picked: PickedThing[]; acts: SelectionActs }) {
  const words = useWords().canvas;
  return (
    <>
      <DropdownMenuItem icon={<Copy size={15} />} shortcut="Mod+C" onClick={acts.copy}>
        {words.copy}
      </DropdownMenuItem>
      <DropdownMenuItem icon={<Copy size={15} />} shortcut="Mod+D" onClick={acts.duplicate}>
        {words.duplicate}
      </DropdownMenuItem>
      <DropdownMenuItem icon={<Frame size={15} />} onClick={acts.frame}>
        {words.frameAround}
      </DropdownMenuItem>
      <DropdownMenuSub label={words.order} icon={<ArrowUpToLine size={15} />}>
        <DropdownMenuItem icon={<ArrowUpToLine size={15} />} shortcut="]" onClick={() => acts.order("front")}>
          {words.toFront}
        </DropdownMenuItem>
        <DropdownMenuItem
          icon={<ArrowDownToLine size={15} />}
          shortcut="["
          onClick={() => acts.order("back")}
        >
          {words.toBack}
        </DropdownMenuItem>
      </DropdownMenuSub>
      {picked.length > 0 && picked.every((x) => sizable.has(x.type) && !x.locked) && (
        <DropdownMenuSub label={words.size} icon={<Scaling size={15} />} className="p-2">
          <Measure
            name={words.width}
            value={shared(picked.map((x) => x.w))}
            onSet={(w) => acts.measure({ w })}
          />
          {!picked.some((x) => noHeight.has(x.type)) && (
            <Measure
              name={words.height}
              value={shared(picked.map((x) => x.h))}
              onSet={(h) => acts.measure({ h })}
            />
          )}
        </DropdownMenuSub>
      )}
      <DropdownMenuItem icon={<Lock size={15} />} shortcut="Shift+Mod+L" onClick={() => acts.lock(true)}>
        {words.lock}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem icon={<Trash2 size={15} />} variant="destructive" onClick={acts.remove}>
        {words.delete}
      </DropdownMenuItem>
    </>
  );
}
/** A size in numbers, for whoever has no mouse at hand. */
function Measure({
  name,
  value,
  onSet,
}: {
  name: string;
  value: number | null | undefined;
  onSet: (n: number) => void;
}) {
  const words = useWords().canvas;
  const old = value ? String(Math.round(value)) : "";
  const done = (e: FocusEvent<HTMLInputElement>) => {
    const typed = Math.round(Number(e.currentTarget.value.replace(",", ".")));
    if (e.currentTarget.value.trim() && typed >= 20 && typed <= 20_000) {
      if (String(typed) !== old) onSet(typed);
    } else e.currentTarget.value = old;
  };
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") return;
    // A letter would otherwise look for a line of the menu.
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      e.currentTarget.blur();
    }
    if (e.key !== "Tab") return;
    const all = [...(e.currentTarget.closest('[role="menu"]')?.querySelectorAll("input") ?? [])];
    const next = all[all.indexOf(e.currentTarget) + (e.shiftKey ? -1 : 1)];
    if (!next) return;
    e.preventDefault();
    next.focus();
  };
  return (
    <label className="flex h-9 items-center gap-3 px-1">
      <span className="flex-1 text-muted-foreground">{name}</span>
      <input
        inputMode="numeric"
        defaultValue={old}
        placeholder={old ? undefined : words.mixed}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={done}
        onKeyDown={keys}
        className="h-8 w-20 rounded-control border border-input bg-surface px-2 text-right tabular-nums"
      />
    </label>
  );
}
