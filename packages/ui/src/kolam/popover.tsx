import { Popover as BasePopover } from "@base-ui/react/popover";
import {
  createContext,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { tv } from "#lib/tv";
import { Button } from "#ui/button";

declare const process: { env: { NODE_ENV?: string } };

/**
 * The surface every overlay shares (menus, popovers, select and picker popups, dialogs, sheets,
 * toasts): border, fill, shadow and blur from the --overlay-* tokens, which fall back to the
 * surface tokens and then to the Flat values. Corners are set with it, since a few overlays round
 * only some of theirs.
 */
const overlaySurface =
  "border-[length:var(--overlay-border-width,var(--border-width-surface,1px))] border-[color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] bg-[var(--overlay-bg,var(--popover))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--overlay-filter,none)]";

/** An overlay's corners: --overlay-radius, then the overlay radius. */
const overlayRadius = "rounded-[var(--overlay-radius,var(--radius-overlay))]";

/**
 * Popover, menu, select, combobox, tooltip and hover card: fade in from --overlay-enter-scale
 * (94%), growing from the trigger and sliding --overlay-enter-y (4 px) from its side. They leave
 * with a plain fade.
 */
const overlayEnter = [
  "origin-[var(--transform-origin,var(--radix-popper-transform-origin,center))]",
  "transition-[opacity,translate,scale] duration-(--duration-base) ease-enter motion-reduce:duration-(--duration-fast)",
  "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
  "motion-safe:starting:[scale:var(--overlay-enter-scale,0.94)] motion-safe:data-starting-style:[scale:var(--overlay-enter-scale,0.94)]",
  "motion-safe:data-[side=bottom]:starting:[translate:0_calc(-1*var(--overlay-enter-y,4px))] motion-safe:data-[side=bottom]:data-starting-style:[translate:0_calc(-1*var(--overlay-enter-y,4px))]",
  "motion-safe:data-[side=top]:starting:[translate:0_var(--overlay-enter-y,4px)] motion-safe:data-[side=top]:data-starting-style:[translate:0_var(--overlay-enter-y,4px)]",
  "motion-safe:data-[side=left]:starting:[translate:var(--overlay-enter-y,4px)_0] motion-safe:data-[side=left]:data-starting-style:[translate:var(--overlay-enter-y,4px)_0]",
  "motion-safe:data-[side=right]:starting:[translate:calc(-1*var(--overlay-enter-y,4px))_0] motion-safe:data-[side=right]:data-starting-style:[translate:calc(-1*var(--overlay-enter-y,4px))_0]",
].join(" ");

export const popoverStyles = tv({
  slots: {
    positioner: "z-(--z-modal) outline-none",
    // Enters with a fade, growing from --overlay-enter-scale (94 %) and sliding --overlay-enter-y
    // (4 px) away from the trigger; it leaves with a plain fade.
    popup: [
      "relative z-(--z-modal) min-w-50 max-w-90 p-3 text-foreground text-sm outline-none",
      overlayRadius,
      overlaySurface,
      overlayEnter,
    ],
    // Points at the trigger: drawn pointing down, turned for the other sides.
    arrow: [
      "flex h-1.5 w-3",
      "data-[side=top]:top-full",
      "data-[side=bottom]:bottom-full data-[side=bottom]:rotate-180",
      "data-[side=left]:left-full data-[side=left]:-rotate-90",
      "data-[side=right]:right-full data-[side=right]:rotate-90",
    ],
    arrowFill: "fill-popover",
    arrowEdge: "fill-none stroke-border",
  },
});

export interface PopoverProps {
  open?: boolean;
  /** Opens the popover at first, when it is not controlled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The side of the trigger it opens on. It flips to the other side when there is no room. */
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  /** Shows an arrow pointing at the trigger. */
  arrow?: boolean;
  /** Where the popover renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /**
   * Lines the panel up with this element instead of the trigger, such as a whole field whose
   * button opens it.
   */
  anchor?: RefObject<HTMLElement | null>;
  children?: ReactNode;
}

export interface PopoverTriggerProps {
  /** The trigger is a button with these looks. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  size?: "sm" | "md" | "lg" | "icon";
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
  /** Data attributes go to the trigger. */
  [dataAttribute: `data-${string}`]: string | undefined;
}

export interface PopoverContentProps {
  className?: string;
  children?: ReactNode;
  /** Names the panel for screen readers, such as "Share". */
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

export interface PopoverCloseProps extends Omit<PopoverTriggerProps, `data-${string}`> {}

export interface PopoverState {
  close: () => void;
  side: NonNullable<PopoverProps["side"]>;
  align: NonNullable<PopoverProps["align"]>;
  arrow: boolean;
  container: HTMLElement | null | undefined;
  anchor: RefObject<HTMLElement | null> | undefined;
}

export const PopoverContext = createContext<PopoverState | null>(null);

export function usePopover(part: string): PopoverState {
  const state = useContext(PopoverContext);
  if (!state) throw new Error(`${part} must be inside a Popover.`);
  return state;
}

/** Open state that works controlled (`open`) or uncontrolled (`defaultOpen`). */
export function useOpenState(
  open: boolean | undefined,
  defaultOpen: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen ?? false);
  const controlled = open !== undefined;
  const isOpen = controlled ? open : uncontrolled;
  const setOpen = useCallback(
    (next: boolean) => {
      if (!controlled) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange],
  );
  return [isOpen, setOpen] as const;
}

/** Set inside a popover's panel, so a popover opened from it can tell it is nested. */
export const InsidePopover = createContext(false);

/** Warns in development when a popover is put inside another popover. */
export function useNestingWarning() {
  const nested = useContext(InsidePopover);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && nested) {
      console.warn(
        "Popover: don't nest popovers. A popover inside another is hard to reach and to close; show the content in the same popover, or use a dialog.",
      );
    }
  }, [nested]);
}

const tabbable =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

function tabbables(root: ParentNode): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(tabbable)].filter(
    (element) =>
      element.closest("[hidden], [inert], [aria-hidden=true]") === null &&
      getComputedStyle(element).visibility !== "hidden",
  );
}

/**
 * Tab past the panel's last control (or Shift+Tab before its first) leaves the popover the way a
 * panel placed right after its trigger would: the popover closes and focus moves to the control
 * after the trigger, or back to the trigger. Returns true when it handled the key.
 */
export function tabOut(
  event: KeyboardEvent,
  panel: HTMLElement,
  trigger: HTMLElement | null,
): boolean {
  if (event.key !== "Tab" || !trigger) return false;
  const inside = tabbables(panel);
  const active = document.activeElement as HTMLElement | null;
  const index = active ? inside.indexOf(active) : -1;
  const leaving = event.shiftKey ? index <= 0 : inside.length === 0 || index === inside.length - 1;
  if (!leaving) return false;
  event.preventDefault();
  if (event.shiftKey) trigger.focus();
  else {
    const page = tabbables(document).filter((element) => !panel.contains(element));
    const next = page[page.indexOf(trigger) + 1];
    (next ?? trigger).focus();
  }
  return true;
}

/** The arrow's shape: a triangle pointing down, with only its slanted edges outlined. */
export const arrowPath = { fill: "M0 0L6 6L12 0Z", edge: "M0 0L6 6L12 0" } as const;

const styles = popoverStyles();

/**
 * A small non-modal panel anchored to its trigger, for quick settings or details. Enter or Space
 * opens it, Esc closes it and returns focus, and it flips to stay on screen.
 */
export function Popover({
  open,
  defaultOpen,
  onOpenChange,
  side = "bottom",
  align = "center",
  arrow = false,
  container,
  anchor,
  children,
}: PopoverProps) {
  useNestingWarning();
  const [isOpen, setOpen] = useOpenState(open, defaultOpen, onOpenChange);
  return (
    <PopoverContext value={{ close: () => setOpen(false), side, align, arrow, container, anchor }}>
      <BasePopover.Root open={isOpen} onOpenChange={(next) => setOpen(next)}>
        {children}
      </BasePopover.Root>
    </PopoverContext>
  );
}

/** Opens the popover. A button by default; `render` swaps in another element. */
export function PopoverTrigger({
  variant = "outline",
  size,
  className,
  render,
  children,
  ...props
}: PopoverTriggerProps & {
  /** Renders the trigger as another element, such as `render={<Button variant="ghost" />}`. */
  render?: ReactElement;
}) {
  return (
    <BasePopover.Trigger
      data-slot="popover-trigger"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BasePopover.Trigger>
  );
}

/** The panel, 200 to 360 px wide, next to the trigger. */
export function PopoverContent({ className, children, ...aria }: PopoverContentProps) {
  const { side, align, arrow, container, anchor } = usePopover("PopoverContent");
  return (
    <BasePopover.Portal container={container ?? undefined}>
      <BasePopover.Positioner
        className={styles.positioner()}
        side={side}
        align={align}
        anchor={anchor}
        sideOffset={arrow ? 8 : 4}
        collisionPadding={8}
      >
        <BasePopover.Popup
          data-slot="popover-content"
          className={styles.popup({ className })}
          {...aria}
        >
          <InsidePopover value={true}>{children}</InsidePopover>
          {arrow ? (
            <BasePopover.Arrow data-slot="popover-arrow" className={styles.arrow()}>
              <svg width="12" height="6" viewBox="0 0 12 6" aria-hidden="true">
                <path d={arrowPath.fill} className={styles.arrowFill()} />
                <path d={arrowPath.edge} className={styles.arrowEdge()} />
              </svg>
            </BasePopover.Arrow>
          ) : null}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}

/** Closes the popover. A button by default; `render` swaps in another element. */
export function PopoverClose({
  variant = "ghost",
  size,
  className,
  render,
  children,
  ...props
}: PopoverCloseProps & {
  /** Renders the close control as another element. */
  render?: ReactElement;
}) {
  return (
    <BasePopover.Close
      data-slot="popover-close"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BasePopover.Close>
  );
}
