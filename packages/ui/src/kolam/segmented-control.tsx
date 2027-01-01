import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { type ComponentProps, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { tv } from "#lib/tv";

declare const process: { env: { NODE_ENV?: string } };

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

/** The registered lengths and the squash keyframes the edges use, added to the page once. */
const indicatorCss = [
  "@property --indicator-start{syntax:'<length>';inherits:false;initial-value:0px}",
  "@property --indicator-end{syntax:'<length>';inherits:false;initial-value:0px}",
  "@property --indicator-squash-now{syntax:'<length>';inherits:false;initial-value:0px}",
  "@keyframes kolam-indicator-squash{from{--indicator-squash-now:var(--indicator-squash,1px)}to{--indicator-squash-now:0px}}",
].join("");

/** Adds the indicator's registered lengths and keyframes to the document, once. */
const addIndicatorCss = (): void => {
  if (typeof document === "undefined" || document.getElementById("kolam-indicator")) return;
  const style = document.createElement("style");
  style.id = "kolam-indicator";
  style.textContent = indicatorCss;
  document.head.append(style);
};

/** The whole move, read from the element: --indicator-duration (200 ms by default). */
const indicatorMove = "var(--indicator-duration,var(--duration-base))";

/** How far the leading edge runs ahead, and how much of that the trailing edge waits. */
const indicatorStretch = "var(--indicator-stretch,0.4)";

const indicatorLead = "var(--indicator-lead,0.35)";

/** The leading edge takes d × (1 − s × (1 − l)). */
const indicatorLeadTime = `calc(${indicatorMove} * (1 - ${indicatorStretch} * (1 - ${indicatorLead})))`;

/** The trailing edge waits d × s × l, then takes the rest of the move. */
const indicatorTrailDelay = `calc(${indicatorMove} * ${indicatorStretch} * ${indicatorLead})`;

const indicatorTrailTime = `calc(${indicatorMove} * (1 - ${indicatorStretch} * ${indicatorLead}))`;

/**
 * The timings of a move, as custom properties to set on the indicator (or on the element whose
 * pseudo-element draws it): the end edge leads a forward move and the start edge a backward one,
 * and the trailing edge is the one that squashes as it lands.
 */
const indicatorTimings = (direction: "forward" | "backward"): Record<string, string> => {
  const forward = direction === "forward";
  return {
    "--indicator-start-time": forward ? indicatorTrailTime : indicatorLeadTime,
    "--indicator-start-delay": forward ? indicatorTrailDelay : "0s",
    "--indicator-end-time": forward ? indicatorLeadTime : indicatorTrailTime,
    "--indicator-end-delay": forward ? "0s" : indicatorTrailDelay,
    "--indicator-squash-start": forward ? "1" : "0",
    "--indicator-squash-end": forward ? "0" : "1",
  };
};

/**
 * Whether an easing is a spring, which an indicator can't take: a stiffness and damping pair such
 * as `500 32`, or a `linear()` curve with more than two stops.
 */
const isSpringEase = (value: string): boolean => {
  const ease = value.trim();
  if (/^\d+(\.\d+)?\s+\d+(\.\d+)?$/.test(ease)) return true;
  return /^linear\(/.test(ease) && ease.split(",").length > 2;
};

/**
 * The easing an indicator moves with: --indicator-ease, unless it is a spring, when the indicator
 * takes --ease-standard instead and development builds warn.
 */
const checkIndicatorEase = (element: HTMLElement): void => {
  const ease = getComputedStyle(element).getPropertyValue("--indicator-ease");
  if (isSpringEase(ease)) {
    element.style.setProperty("--indicator-ease-now", "var(--ease-standard)");
    if (process.env.NODE_ENV !== "production") {
      console.warn("A spring can't be an indicator ease.");
    }
  } else {
    element.style.removeProperty("--indicator-ease-now");
  }
};

/** Whether motion is reduced for an element: `data-reduced-motion` on it or an ancestor, else the system. */
const indicatorReduced = (element: Element): boolean => {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
};

/**
 * Places an edge-placed indicator element (one whose insets read --indicator-start and
 * --indicator-end) at new edges, in px from its box's start and end. With a direction it moves
 * there: the edge that leads, the squash restarted, and `data-direction` on `root`. With reduced
 * motion it jumps, and its first placement never slides.
 */
const placeIndicator = (
  indicator: HTMLElement,
  root: HTMLElement,
  edges: { start: number; end: number },
  direction: "forward" | "backward" | null,
): void => {
  const reduced = indicatorReduced(root);
  if (direction) root.setAttribute("data-direction", direction);
  if (direction && !reduced && indicator.hasAttribute("data-ready")) {
    for (const [name, value] of Object.entries(indicatorTimings(direction))) {
      indicator.style.setProperty(name, value);
    }
    checkIndicatorEase(indicator);
    // The squash plays again on every move, so quick presses never skip it.
    indicator.removeAttribute("data-moving");
    void indicator.offsetWidth;
    indicator.setAttribute("data-moving", "");
    indicator.setAttribute("data-animate", "");
  } else if (reduced || !indicator.hasAttribute("data-ready")) {
    // A placement that isn't a move, such as a resize, leaves a move under way alone.
    indicator.removeAttribute("data-animate");
    indicator.removeAttribute("data-moving");
  }
  indicator.style.setProperty("--indicator-start", `${edges.start}px`);
  indicator.style.setProperty("--indicator-end", `${edges.end}px`);
  indicator.setAttribute("data-ready", "");
};

/** The start and end insets of `box` inside `frame`, in the reading direction. */
const edgesWithin = (frame: DOMRect, box: DOMRect, rtl: boolean) => {
  const left = box.left - frame.left;
  const right = frame.right - box.right;
  return rtl ? { start: right, end: left } : { start: left, end: right };
};

export const segmentedControlStyles = tv({
  slots: {
    root: "relative inline-flex w-fit items-center gap-0.5 rounded-control bg-[var(--segmented-bg,var(--muted))] p-0.5",
    // The highlight is placed by its two edges. They slide to the selected option over
    // --indicator-duration with --indicator-ease, the edge in the direction of travel first
    // (--indicator-stretch, --indicator-lead), and it squashes by --indicator-squash as it lands.
    // It jumps when reduced motion is on.
    indicator: [
      "pointer-events-none absolute top-0.5 bottom-0.5 rounded-badge bg-[var(--segmented-selected-bg,var(--segment))] shadow-[shadow:var(--segmented-selected-shadow,var(--segmented-control-shadow,var(--shadow-segment)))]",
      "[inset-inline-start:calc(var(--indicator-start)+var(--indicator-squash-now)*var(--indicator-squash-start,0))] [inset-inline-end:calc(var(--indicator-end)+var(--indicator-squash-now)*var(--indicator-squash-end,0))]",
      "opacity-0 data-[ready]:opacity-100",
      "data-[animate]:motion-safe:[transition-property:--indicator-start,--indicator-end] data-[animate]:motion-safe:[transition-duration:var(--indicator-start-time,var(--indicator-duration,var(--duration-base))),var(--indicator-end-time,var(--indicator-duration,var(--duration-base)))] data-[animate]:motion-safe:[transition-delay:var(--indicator-start-delay,0s),var(--indicator-end-delay,0s)] data-[animate]:motion-safe:[transition-timing-function:var(--indicator-ease-now,var(--indicator-ease,var(--ease-standard)))]",
      "data-[moving]:motion-safe:[animation:kolam-indicator-squash_var(--duration-fast)_var(--ease-standard)_var(--indicator-duration,var(--duration-base))]",
    ],
    option: [
      "relative inline-flex cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-badge px-3 font-[number:var(--segmented-control-weight,var(--weight-control,500))] text-muted-foreground text-sm",
      "transition-colors duration-(--duration-fast) ease-standard hover:text-foreground aria-checked:text-[color:var(--segmented-selected-fg,var(--foreground))]",
      "[&_svg]:size-icon-sm [&_svg]:shrink-0 [&_svg]:pointer-events-none",
      "data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
      focusRing,
      disabledControl,
      touchTarget,
    ],
  },
  variants: {
    size: {
      sm: { option: "h-chip px-2.5" },
      md: { option: "h-control-sm" },
    },
    fullWidth: {
      true: { root: "flex w-full", option: "min-w-0 flex-1 basis-0" },
      false: {},
    },
  },
  defaultVariants: { size: "md", fullWidth: false },
});

export interface SegmentedControlOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps
  extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "dir"> {
  /** Two to five options. */
  options: SegmentedControlOption[];
  /** The selected option, when you control it. */
  value?: string;
  /** The option selected at first; the first enabled option when left out. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** sm: 28 px options; md: 32 px. */
  size?: "sm" | "md";
  /** Fills the container, splitting the width equally between the options. */
  fullWidth?: boolean;
  /** Names the set of options for assistive technology, such as "Calendar range". */
  "aria-label"?: string;
  name?: string;
  disabled?: boolean;
}

/**
 * Places the highlight under the checked option by its two edges, measured from the root, and
 * measures again when the value, the options or any option's size changes. A move to a later
 * option is `forward` (the end edge leads), to an earlier one `backward`, and the root says which
 * in `data-direction`. The first placement never slides, and with reduced motion, or
 * `data-reduced-motion="always"` from MotionConfig, it jumps.
 */
export function useSegmentIndicator(value: string, options: readonly SegmentedControlOption[]) {
  const rootRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const last = useRef<number | null>(null);
  const keys = options.map((option) => option.value).join("\n");

  useLayoutEffect(() => {
    const root = rootRef.current;
    const indicator = indicatorRef.current;
    if (!root || !indicator) return;
    addIndicatorCss();
    const radios = () => [...root.querySelectorAll<HTMLElement>('[role="radio"]')];
    const checkedIndex = () =>
      radios().findIndex((radio) => radio.getAttribute("aria-checked") === "true");
    const place = (direction: "forward" | "backward" | null) => {
      const checked = radios()[checkedIndex()];
      if (!checked) {
        indicator.removeAttribute("data-ready");
        return;
      }
      const rtl = getComputedStyle(root).direction === "rtl";
      const edges = edgesWithin(root.getBoundingClientRect(), checked.getBoundingClientRect(), rtl);
      placeIndicator(indicator, root, edges, direction);
    };
    const index = checkedIndex();
    const before = last.current;
    last.current = index;
    place(
      before !== null && index >= 0 && before !== index
        ? index > before
          ? "forward"
          : "backward"
        : null,
    );

    if (typeof ResizeObserver === "undefined") return;
    // A resize, or options that change while the size doesn't, measure again with no slide.
    const observer = new ResizeObserver(() => place(null));
    observer.observe(root);
    for (const radio of radios()) observer.observe(radio);
    return () => observer.disconnect();
  }, [value, keys]);

  return { rootRef, indicatorRef };
}

/** Switches between views of the same content, like Day, Week and Month. */
export function SegmentedControl({
  options,
  value,
  defaultValue,
  onValueChange,
  size,
  fullWidth,
  className,
  ...props
}: SegmentedControlProps) {
  const [inner, setInner] = useState(
    () => defaultValue ?? options.find((option) => !option.disabled)?.value ?? "",
  );
  const current = value ?? inner;
  const { rootRef, indicatorRef } = useSegmentIndicator(current, options);
  const styles = segmentedControlStyles({ size, fullWidth });

  if (process.env.NODE_ENV !== "production" && (options.length < 2 || options.length > 5)) {
    console.warn("SegmentedControl: use 2 to 5 options; a Select suits longer lists.");
  }

  return (
    <RadioGroup
      ref={rootRef}
      data-slot="segmented-control"
      value={current}
      onValueChange={(next) => {
        if (value === undefined) setInner(next as string);
        onValueChange?.(next as string);
      }}
      className={styles.root({ className })}
      {...props}
    >
      <span
        aria-hidden="true"
        ref={indicatorRef}
        data-slot="segmented-control-indicator"
        className={styles.indicator()}
      />
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          data-slot="segmented-control-option"
          className={styles.option()}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
