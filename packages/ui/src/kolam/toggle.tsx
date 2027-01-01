import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import type { ComponentProps } from "react";
import { tv } from "#lib/tv";

/** Control heights: sm 32 px, md follows the density (32 / 38 / 44 px), lg 44 px. */
const controlHeight = {
  sm: "h-control-sm",
  md: "h-control",
  lg: "h-control-lg",
} as const;

/** On touch screens a control's hit area never goes below 44 × 44 px, whatever the density. */
const touchTarget = "pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min";

/**
 * Keyboard focus on buttons, tabs, cards and triggers: a 2 px gap, then the ring. The ring wins
 * over any shadow the control shows when checked, selected or invalid.
 */
const focusRing =
  "outline-none focus-visible:shadow-focus-ring focus-visible:aria-checked:shadow-focus-ring focus-visible:aria-selected:shadow-focus-ring focus-visible:aria-invalid:shadow-focus-ring";

/**
 * A disabled control: 50 % opacity and no hover. The control also keeps a cue besides opacity:
 * its label text, and aria-disabled when it stays focusable.
 */
const disabledControl =
  "disabled:pointer-events-none disabled:opacity-(--opacity-disabled) aria-disabled:pointer-events-none aria-disabled:opacity-(--opacity-disabled)";

/** The colour transitions of a pressable control, plus its scale for --press-scale. */
const pressTransition =
  "transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,scale] duration-(--duration-fast) ease-standard";

/** Button, toggle: scale to --press-scale while pressed (1, none, by default). */
const pressScale = "motion-safe:active:[scale:var(--press-scale,1)]";

export const toggleStyles = tv({
  base: [
    "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-[number:var(--toggle-weight,var(--weight-control,500))] text-foreground text-sm",
    // Colours change at --duration-fast; pressed, it scales to --press-scale (1, none, by default).
    pressTransition,
    pressScale,
    "[&_svg]:size-icon-md [&_svg]:shrink-0 [&_svg]:pointer-events-none",
    "hover:bg-hover aria-pressed:bg-muted aria-pressed:hover:bg-muted-hover",
    focusRing,
    disabledControl,
    touchTarget,
  ],
  variants: {
    variant: {
      default: "bg-transparent",
      outline:
        "border-[length:var(--toggle-border-width,var(--border-width-control,1px))] border-[color:var(--toggle-border-color,var(--border-color-control,var(--input)))] bg-surface",
    },
    size: {
      sm: `${controlHeight.sm} min-w-control-sm px-2`,
      md: `${controlHeight.md} min-w-control px-2.5`,
      lg: `${controlHeight.lg} min-w-control-lg px-3 text-base`,
      // Ours: a 28 px tab in a bar. Its icon keeps its own size, and .reach gives it 44 px to touch.
      tool: "reach flex h-7 gap-1.5 px-2.5 text-meta pointer-coarse:min-h-0 pointer-coarse:min-w-0 aria-pressed:bg-nav-active aria-pressed:hover:bg-nav-active [&_svg]:size-auto",
    },
  },
  defaultVariants: { variant: "default", size: "md" },
});

export interface ToggleProps
  extends Omit<ComponentProps<"button">, "value" | "defaultValue" | "onChange"> {
  /** On or off, when you control it. */
  pressed?: boolean;
  /** On or off at first, when the toggle keeps its own state. */
  defaultPressed?: boolean;
  /** Called with the new state when the person switches it. */
  onPressedChange?: (pressed: boolean) => void;
  variant?: "default" | "outline";
  size?: "sm" | "md" | "lg" | "tool";
}

/** A button that stays on or off, like Bold in a text toolbar. aria-pressed carries the state. */
export function Toggle({ variant, size, className, type, onPressedChange, ...props }: ToggleProps) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      type={type ?? "button"}
      className={toggleStyles({ variant, size, className })}
      onPressedChange={onPressedChange ? (pressed) => onPressedChange(pressed) : undefined}
      {...props}
    />
  );
}
