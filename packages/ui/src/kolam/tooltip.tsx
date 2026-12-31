import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import {
  createElement,
  isValidElement,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { tv } from "#lib/tv";
import { Kbd } from "#ui/kbd";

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

/**
 * The keys of a shortcut: split at "+" when it has one ("Mod+K"), otherwise one key per symbol
 * with letters and digits kept together ("⌘K" is ⌘ and K; "F2" stays one key).
 */
export function shortcutKeys(shortcut: string): string[] {
  if (shortcut.length > 1 && shortcut.includes("+")) return shortcut.split("+").filter(Boolean);
  return shortcut.match(/[\p{L}\p{N}]+|\S/gu) ?? [];
}

export const tooltipStyles = tv({
  slots: {
    positioner: "z-(--z-tooltip)",
    // Enters with a fade, growing from --overlay-enter-scale (94 %) and sliding --overlay-enter-y
    // (4 px) away from the trigger; it leaves with a plain fade.
    popup: [
      "z-(--z-tooltip) flex max-w-60 items-center gap-2 rounded-badge bg-primary px-2 py-1 font-medium text-primary-foreground text-xs",
      overlayEnter,
      // Opened inside the warm window, it shows at once with no enter animation.
      "data-[instant]:transition-none",
    ],
    // The keys read as quiet text on the tooltip's fill ("Search ⌘K"), not as boxed key caps.
    shortcut: [
      "[&>*+*]:-ms-1 [&_[data-slot=kbd-key]]:h-auto [&_[data-slot=kbd-key]]:min-w-0 [&_[data-slot=kbd-key]]:border-0 [&_[data-slot=kbd-key]]:bg-transparent [&_[data-slot=kbd-key]]:px-0",
      "[&_[data-slot=kbd-key]]:font-normal [&_[data-slot=kbd-key]]:text-primary-foreground/70 [&_[data-slot=kbd-key]]:text-xs [&_[data-slot=kbd-key]]:tracking-wide",
    ],
    // Disabled buttons get no pointer or focus events, so they sit in a focusable wrapper.
    wrapper: "inline-flex rounded-control outline-none focus-visible:shadow-focus-ring",
  },
});

export interface TooltipProps {
  /** The short label: "Copy link". Keep it plain text; tooltips are never interactive. */
  content: ReactNode;
  /**
   * A keyboard shortcut shown after the label: symbols such as "⌘K" (one key per symbol), or keys
   * joined by "+" such as "Mod+K", where "Mod" shows ⌘ on Apple devices and Ctrl elsewhere.
   */
  shortcut?: string;
  /** The side of the trigger it shows on. It flips when there is no room. */
  side?: "top" | "right" | "bottom" | "left";
  /** Milliseconds the pointer rests on the trigger before it shows. Keyboard focus shows it at once. */
  delay?: number;
  open?: boolean;
  /** Shows the tooltip at first, when it is not controlled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where the tooltip renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Classes for the tooltip itself. */
  className?: string;
  /** The trigger: one element, such as an icon button with an aria-label. */
  children: ReactElement;
}

/**
 * The element the tooltip attaches to. A disabled control gets no pointer or focus events, so it is
 * wrapped in a span that does, and that keyboard focus can reach.
 */
export function triggerElement(
  child: ReactNode,
  wrapperClass: string,
  /** What the tooltip says. A disabled button can't have the focus, so what stands in for it needs a name. */
  label?: ReactNode,
): ReactElement {
  if (isValidElement<{ disabled?: boolean }>(child) && !child.props.disabled) return child;
  return createElement(
    "span",
    {
      "data-slot": "tooltip-wrapper",
      tabIndex: isValidElement(child) ? 0 : undefined,
      ...(isValidElement(child) && typeof label === "string"
        ? { role: "group", "aria-label": label }
        : {}),
      className: wrapperClass,
    },
    child,
  );
}

/** When a tooltip last closed, across every tooltip on the page. */
let lastClosedAt = Number.NEGATIVE_INFINITY;
/** How many tooltips are open now, so moving straight from one to the next is warm too. */
let openTooltips = 0;

/**
 * A tooltip's open state with the warm window: when another tooltip closed less than
 * --tooltip-warm-window ago (0 ms, off, by default), pointing at this trigger opens it at once,
 * with no delay and no enter animation (`instant`). Controlled `open` still wins.
 */
export function useWarmTooltip(
  open: boolean | undefined,
  defaultOpen: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const [inner, setInner] = useState(defaultOpen ?? false);
  const [instant, setInstant] = useState(false);
  const shown = open ?? inner;
  const change = (next: boolean) => {
    if (next && !shown) openTooltips++;
    if (!next && shown) openTooltips = Math.max(0, openTooltips - 1);
    if (!next) {
      lastClosedAt = performance.now();
      setInstant(false);
    }
    setInner(next);
    if (next !== shown) onOpenChange?.(next);
  };
  const onPointerEnter = (event: PointerEvent<HTMLElement>) => {
    const value = getComputedStyle(event.currentTarget)
      .getPropertyValue("--tooltip-warm-window")
      .trim();
    const number = Number.parseFloat(value);
    const warmMs = value.endsWith("ms") ? number : number * 1000;
    // Another tooltip may still be closing when the pointer reaches this one; that counts as warm.
    const warm = openTooltips > 0 || performance.now() - lastClosedAt <= warmMs;
    if (shown || !(warmMs > 0) || !warm) return;
    setInstant(true);
    change(true);
  };
  // A tooltip that goes away while open no longer counts as open.
  const counted = useRef(false);
  counted.current = shown;
  useEffect(
    () => () => {
      if (counted.current) openTooltips = Math.max(0, openTooltips - 1);
    },
    [],
  );
  return { shown, instant, change, onPointerEnter };
}

const styles = tooltipStyles();

/**
 * A short label for an icon button, or a hint with its shortcut. It shows on hover after `delay`
 * and at once on keyboard focus; Esc hides it. A disabled trigger is wrapped so it still shows.
 */
export function Tooltip({
  content,
  shortcut,
  side = "top",
  delay = 600,
  open,
  defaultOpen,
  onOpenChange,
  container,
  className,
  children,
}: TooltipProps) {
  const warm = useWarmTooltip(open, defaultOpen, onOpenChange);
  return (
    <BaseTooltip.Root open={warm.shown} onOpenChange={(next) => warm.change(next)}>
      <BaseTooltip.Trigger
        data-slot="tooltip-trigger"
        delay={delay}
        onPointerEnter={warm.onPointerEnter}
        render={triggerElement(children, styles.wrapper(), content)}
      />
      <BaseTooltip.Portal container={container ?? undefined}>
        <BaseTooltip.Positioner
          className={styles.positioner()}
          side={side}
          sideOffset={6}
          collisionPadding={8}
        >
          <BaseTooltip.Popup
            data-slot="tooltip"
            data-instant={warm.instant ? "" : undefined}
            className={styles.popup({ className })}
          >
            {content}
            {shortcut ? <Kbd keys={shortcutKeys(shortcut)} className={styles.shortcut()} /> : null}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
