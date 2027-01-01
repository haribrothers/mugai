import {
  type ComponentProps,
  cloneElement,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { VariantProps } from "tailwind-variants";
import { tv } from "#lib/tv";

declare const process: { env: { NODE_ENV?: string } };

/** Control heights: sm 32 px, md follows the density (32 / 38 / 44 px), lg 44 px. */
const controlHeight = {
  sm: "h-control-sm",
  md: "h-control",
  lg: "h-control-lg",
} as const;

/** On touch screens a control's hit area never goes below 44 × 44 px, whatever the density. */
const touchTarget = "pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min";

/**
 * Keyboard focus on a control with a token shadow, such as shadow-[shadow:var(--button-shadow,0_0_#0000)]:
 * the ring takes Tailwind's ring slot in the same box-shadow list, so a shadow a look gives the
 * control still shows outside the ring. The control's shadow class writes the list.
 */
const focusRingLayered = "outline-none focus-visible:[--tw-ring-shadow:var(--focus-ring)]";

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

/**
 * The resting shadow from --button-shadow, swapped for --button-press-shadow while pressed, when
 * the button also moves by --button-press-x and --button-press-y. All are none unless a look sets
 * them. Pressing only changes variables, so a shadow or translate class given to one button stays
 * in every state; the move needs --button-press-y (x is 0 unless set).
 */
const buttonDepth =
  "shadow-[shadow:var(--button-current-shadow,var(--button-shadow,0_0_#0000))] active:[--button-current-shadow:var(--button-press-shadow)] active:[transform:translate(var(--button-press-x,0px),var(--button-press-y))]";

export const buttonStyles = tv({
  base: [
    "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap text-sm",
    // Weight from the button and control tokens; case and tracking follow the parent until set.
    "font-[number:var(--button-weight,var(--weight-control,500))] [text-transform:var(--button-case)] tracking-[var(--button-tracking)]",
    "rounded-[var(--button-radius,var(--radius-control))]",
    // Colours change at --duration-fast; pressed, it scales to --press-scale (1, none, by default).
    pressTransition,
    pressScale,
    // The state layer: the text colour over the fill at --state-hover-opacity on hover and
    // --state-press-opacity while pressed. Both are 0 until a look sets them, so no layer shows.
    // It is the ::before element: ::after is the 44 px touch area some buttons take.
    "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-current before:opacity-0 before:transition-opacity before:duration-(--duration-fast) before:ease-standard",
    "hover:before:opacity-[var(--state-hover-opacity,0)] active:before:opacity-[var(--state-press-opacity,0)]",
    "[&_svg]:size-icon-sm [&_svg]:shrink-0 [&_svg]:pointer-events-none",
    "aria-busy:cursor-progress",
    // The focus ring joins the button's shadow in one box-shadow list.
    focusRingLayered,
    disabledControl,
    touchTarget,
  ],
  variants: {
    variant: {
      default: [
        "border-[length:var(--button-border-width,0px)] border-[color:var(--button-border-color,transparent)]",
        buttonDepth,
        "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover",
      ],
      secondary: [
        "border-[length:var(--button-border-width,0px)] border-[color:var(--button-border-color,transparent)]",
        buttonDepth,
        "bg-muted text-foreground hover:bg-muted-hover active:bg-muted-hover",
      ],
      outline: [
        "border-[length:var(--button-border-width,var(--border-width-control,1px))] border-[color:var(--button-border-color,var(--border-color-control,var(--input)))]",
        buttonDepth,
        "bg-[var(--button-outline-bg,var(--surface))] text-foreground hover:bg-hover active:bg-hover",
      ],
      ghost: "bg-transparent text-foreground shadow-none hover:bg-hover active:bg-hover",
      destructive: [
        "border-[length:var(--button-border-width,0px)] border-[color:var(--button-border-color,transparent)]",
        buttonDepth,
        "bg-danger text-danger-foreground hover:bg-danger-hover active:bg-danger-hover",
      ],
      link: "bg-transparent px-0 text-accent-text underline underline-offset-4 shadow-none before:hidden hover:no-underline",
    },
    size: {
      sm: `${controlHeight.sm} px-3 text-ui`,
      md: `${controlHeight.md} px-4`,
      lg: `${controlHeight.lg} px-5 text-base`,
      icon: `${controlHeight.md} w-control px-0`,
      // Ours: 28 px in a bar, a row or a field, with an icon only or with words. The icon keeps its own size, and .reach gives it 44 px to touch.
      tool: "reach flex size-7 gap-0 px-0 pointer-coarse:min-h-0 pointer-coarse:min-w-0 [&_svg]:size-auto",
      words: "reach flex h-7 gap-1.5 px-2 text-meta font-normal pointer-coarse:min-h-0 pointer-coarse:min-w-0 [&_svg]:size-auto",
    },
  },
  compoundVariants: [{ variant: "link", class: "px-0" }],
  defaultVariants: { variant: "default", size: "md" },
});

export type ButtonVariants = VariantProps<typeof buttonStyles>;

export interface ButtonProps extends Omit<ComponentProps<"button">, "children"> {
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  size?: "sm" | "md" | "lg" | "icon" | "tool" | "words";
  /** Shows the spinner, keeps the width, sets aria-busy and ignores clicks while true. */
  loading?: boolean;
  /** Icon before the label. */
  startIcon?: ReactNode;
  /** Icon after the label. */
  endIcon?: ReactNode;
  /** Base UI: render as another element, such as `render={<a href="/docs" />}`. */
  render?: ReactElement;
  /** Radix variant only: render the single child element with the button's props and styles. */
  asChild?: boolean;
  children?: ReactNode;
}

type AnyProps = Record<string, unknown>;

/** Joins our props with an element's own: classes concatenate, handlers both run. */
function mergeProps(ours: AnyProps, theirs: AnyProps): AnyProps {
  const merged: AnyProps = { ...ours, ...theirs };
  for (const key of Object.keys(ours)) {
    const a = ours[key];
    const b = theirs[key];
    if (key === "className") merged.className = [a, b].filter(Boolean).join(" ");
    else if (key === "style") merged.style = { ...(a as object), ...(b as object) };
    else if (/^on[A-Z]/.test(key) && typeof a === "function" && typeof b === "function") {
      merged[key] = (...args: unknown[]) => {
        (b as (...x: unknown[]) => void)(...args);
        (a as (...x: unknown[]) => void)(...args);
      };
    }
  }
  return merged;
}

function Spinner() {
  return (
    <svg
      data-slot="spinner"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className="motion-safe:animate-spin"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Starts an action. Six variants, three sizes and a square icon size. */
export function Button({
  variant,
  size,
  loading = false,
  startIcon,
  endIcon,
  render,
  asChild = false,
  className,
  children,
  onClick,
  type,
  style,
  ref: forwardedRef,
  ...props
}: ButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  // The button measures itself and also hands its element to a parent, such as a menu trigger.
  const setRef = useCallback(
    (node: HTMLButtonElement | null) => {
      ref.current = node;
      if (typeof forwardedRef === "function") return forwardedRef(node);
      if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );
  const [minWidth, setMinWidth] = useState<number | undefined>(undefined);

  // Loading never makes the button narrower than it was.
  useLayoutEffect(() => {
    if (loading && ref.current) setMinWidth(ref.current.offsetWidth);
    if (!loading) setMinWidth(undefined);
  }, [loading]);

  if (process.env.NODE_ENV !== "production" && (size === "icon" || size === "tool")) {
    if (!props["aria-label"] && !props["aria-labelledby"]) {
      console.warn("Button: an icon-only button needs an aria-label.");
    }
  }

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  const content = (
    <>
      {loading ? <Spinner /> : startIcon}
      {children}
      {endIcon}
    </>
  );
  const ours: AnyProps = {
    ...props,
    ref: setRef,
    className: buttonStyles({ variant, size, className }),
    style: minWidth === undefined ? style : { ...style, minWidth },
    onClick: handleClick,
    "aria-busy": loading || undefined,
    "data-slot": "button",
  };

  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<AnyProps>;
    return cloneElement(
      child,
      mergeProps(ours, child.props),
      <>
        {loading ? <Spinner /> : startIcon}
        {child.props.children as ReactNode}
        {endIcon}
      </>,
    );
  }
  if (render && isValidElement(render)) {
    const element = render as ReactElement<AnyProps>;
    return cloneElement(element, mergeProps(ours, element.props), content);
  }
  return (
    <button {...(ours as ButtonProps)} type={type ?? "button"}>
      {content}
    </button>
  );
}
