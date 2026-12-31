import { Check, ChevronDown, Link as Follow, Minus, PencilRuler, Plus, SquarePen } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { type CanvasColor, type CanvasLook, clampTextSize, type StickyColor, textSizes } from "#lib/canvas";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { DropdownMenu, DropdownMenuItem } from "#ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";
import { Tooltip } from "#ui/tooltip";

export const canvasBar =
  "mg-pop flex w-max items-center gap-0.5 rounded-overlay border border-border bg-popover p-1 text-ui text-foreground shadow-overlay";
/** A quiet button in a bar that opens something. */
export const barTrigger =
  "reach flex h-8 shrink-0 items-center gap-0.5 rounded-control px-1.5 text-muted-foreground transition-colors duration-fast hover:bg-hover hover:text-foreground";
const chosen = "bg-accent-subtle text-accent-text hover:bg-accent-subtle hover:text-accent-text";

export interface BarButtonProps extends ComponentProps<"button"> {
  label: string;
  shortcut?: string;
  active?: boolean;
  side?: "top" | "right" | "bottom";
}
export function BarButton({
  label,
  shortcut,
  active,
  side = "top",
  className,
  children,
  ...rest
}: BarButtonProps) {
  return (
    <Tooltip content={label} shortcut={shortcut} side={side}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        {...rest}
        className={cn(
          "reach flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded-control px-1.5 text-muted-foreground transition-colors duration-fast hover:bg-hover hover:text-foreground disabled:opacity-35",
          active && chosen,
          className,
        )}
      >
        {children}
      </button>
    </Tooltip>
  );
}
export const BarDivider = ({ flat }: { flat?: boolean }) => (
  <span className={cn("shrink-0 bg-border", flat ? "mx-1 my-0.5 h-px self-stretch" : "mx-0.5 h-5 w-px")} />
);

export interface BarOption {
  id: string;
  name: string;
  icon?: ReactNode;
  on?: boolean;
  run: () => void;
}
/** A button with an arrow that opens a short list. The chosen line has a tick. */
export function BarMenu({ label, icon, options }: { label: string; icon: ReactNode; options: BarOption[] }) {
  return (
    <DropdownMenu
      align="center"
      trigger={
        <button type="button" aria-label={label} title={label} className={barTrigger}>
          {icon}
          <ChevronDown size={11} aria-hidden="true" />
        </button>
      }
    >
      {options.map((o) => (
        <DropdownMenuItem key={o.id} label={o.name} icon={o.icon} onClick={o.run}>
          <span className="flex items-center gap-3">
            {o.name}
            {o.on && <Check size={13} className="ml-auto" aria-hidden="true" />}
          </span>
        </DropdownMenuItem>
      ))}
    </DropdownMenu>
  );
}

const struck =
  "linear-gradient(135deg, transparent 47%, var(--danger-text) 47%, var(--danger-text) 53%, transparent 53%)";
export type SwatchKind = "fill" | "line" | "sticky";
const swatch = (color: string, kind: SwatchKind) =>
  kind === "sticky"
    ? `var(--sticky-${color})`
    : color === "none"
      ? struck
      : `var(--cv-${color}${kind === "line" ? "-line" : ""})`;
export interface SwatchesProps<T extends CanvasColor | StickyColor> {
  label: string;
  value: T;
  list: T[];
  /** Shows the colour of a fill, of its line, or of paper for notes. Default: fill. */
  kind?: SwatchKind;
  onPick: (color: T) => void;
}
/** A dot that opens the colours to pick from. */
export function Swatches<T extends CanvasColor | StickyColor>({
  label,
  value,
  list,
  kind = "fill",
  onPick,
}: SwatchesProps<T>) {
  const { colours, named } = useWords().canvas;
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen} side="top" align="center">
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={named(label, colours[value])}
            title={label}
            className={cn(barTrigger, "w-8 justify-center px-0")}
          >
            <span
              className="size-[18px] rounded-full border border-foreground/25"
              style={{ background: swatch(value, kind) }}
            />
          </button>
        }
      />
      <PopoverContent aria-label={label} className="w-auto min-w-0 p-2">
        <div className="grid grid-cols-6 gap-1">
          {list.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={colours[color]}
              title={colours[color]}
              aria-pressed={color === value}
              onClick={() => {
                onPick(color);
                setOpen(false);
              }}
              className={cn(
                "reach grid size-7 place-items-center rounded-full transition-transform duration-fast hover:scale-110",
                color === value && "ring-2 ring-ring",
              )}
            >
              <span
                className="size-[22px] rounded-full border border-foreground/20"
                style={{ background: swatch(color, kind) }}
              />
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** A new size for words: one step, or a set size. "auto" lets a note's words fit the paper. */
export type TextResize = { by: 1 | -1 } | { to: number | "auto" };
export interface SizeFieldProps {
  /** Null when the picked things differ. */
  value: number | null;
  /** Whether the words fit their paper by themselves. Left out where they can't. */
  auto?: boolean;
  onChange: (how: TextResize) => void;
}
/** The size of the words: step it, type it or pick it. */
export function SizeField({ value, auto, onChange }: SizeFieldProps) {
  const words = useWords().canvas;
  const [open, setOpen] = useState(false);
  const size = value === null ? null : Math.round(value);
  const pick = (to: number | "auto") => {
    onChange({ to });
    setOpen(false);
  };
  return (
    <div role="group" aria-label={words.textSize} className="flex items-center">
      <BarButton
        label={words.smaller}
        shortcut="Shift+Mod+,"
        className="min-w-6 px-1"
        onClick={() => onChange({ by: -1 })}
      >
        <Minus size={14} aria-hidden="true" />
      </BarButton>
      <Popover open={open} onOpenChange={setOpen} side="top" align="center">
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-label={words.named(words.textSize, size === null ? words.mixed : String(size))}
              title={words.textSize}
              className={cn(barTrigger, "min-w-8 justify-center px-1 tabular-nums")}
            >
              {size ?? words.mixed}
            </button>
          }
        />
        <PopoverContent aria-label={words.textSize} className="w-[196px] min-w-0 p-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const typed = Number(new FormData(e.currentTarget).get("size"));
              if (typed > 0) pick(clampTextSize(typed));
            }}
          >
            <input
              name="size"
              type="number"
              min={6}
              max={400}
              defaultValue={size ?? ""}
              placeholder={words.mixed}
              aria-label={words.exactSize}
              onFocus={(e) => e.currentTarget.select()}
              className="h-8 w-full rounded-control border border-input bg-surface px-2.5 tabular-nums"
            />
          </form>
          <div className="mt-1.5 grid grid-cols-5 gap-0.5">
            {textSizes.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={n === size}
                onClick={() => pick(n)}
                className={cn(
                  "h-8 rounded-control tabular-nums hover:bg-hover",
                  n === size && ["font-medium", chosen],
                )}
              >
                {n}
              </button>
            ))}
          </div>
          {auto !== undefined && (
            <button
              type="button"
              aria-pressed={auto}
              onClick={() => pick("auto")}
              className="mt-1 flex h-8 w-full items-center justify-between rounded-control px-2 hover:bg-hover"
            >
              {words.fitPaper}
              {auto && <Check size={13} aria-hidden="true" />}
            </button>
          )}
        </PopoverContent>
      </Popover>
      <BarButton
        label={words.larger}
        shortcut="Shift+Mod+."
        className="min-w-6 px-1"
        onClick={() => onChange({ by: 1 })}
      >
        <Plus size={14} aria-hidden="true" />
      </BarButton>
    </div>
  );
}

export interface LookMenuProps {
  /** Null when the picked things differ. "canvas" follows the canvas. */
  value: CanvasLook | "canvas" | null;
  /** What the canvas itself is drawn like. */
  canvas: CanvasLook;
  onPick: (look: CanvasLook | undefined) => void;
}
/** Clean or sketch, for the picked things alone. */
export function LookMenu({ value, canvas, onPick }: LookMenuProps) {
  const words = useWords().canvas;
  const Icon = value === "sketch" || (value !== "clean" && canvas === "sketch") ? SquarePen : PencilRuler;
  return (
    <BarMenu
      label={words.style}
      icon={<Icon size={15} aria-hidden="true" />}
      options={[
        {
          id: "clean",
          name: words.looks.clean,
          icon: <PencilRuler size={14} />,
          on: value === "clean",
          run: () => onPick("clean"),
        },
        {
          id: "sketch",
          name: words.looks.sketch,
          icon: <SquarePen size={14} />,
          on: value === "sketch",
          run: () => onPick("sketch"),
        },
        {
          id: "canvas",
          name: words.sameLook,
          icon: <Follow size={14} />,
          on: value === "canvas",
          run: () => onPick(undefined),
        },
      ]}
    />
  );
}
