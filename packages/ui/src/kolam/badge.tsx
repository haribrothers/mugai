import { Children, type ComponentProps, isValidElement, type ReactNode } from "react";
import { tv } from "#lib/tv";
import { useWords } from "#lib/words";
import { Icon } from "#ui/icon";

/**
 * On touch screens a small part (a remove button, a thumb, an icon button inside a field) takes
 * taps across 44 × 44 px without changing how it looks: a clear box centred on it. The part needs
 * a position (relative or absolute), and neighbouring parts need 44 px between their centres.
 */
const touchHitArea =
  "pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-touch-min pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:content-['']";

/**
 * Keyboard focus on buttons, tabs, cards and triggers: a 2 px gap, then the ring. The ring wins
 * over any shadow the control shows when checked, selected or invalid.
 */
const focusRing =
  "outline-none focus-visible:shadow-focus-ring focus-visible:aria-checked:shadow-focus-ring focus-visible:aria-selected:shadow-focus-ring focus-visible:aria-invalid:shadow-focus-ring";

export const badgeStyles = tv({
  slots: {
    root: "inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap rounded-badge font-medium [&_svg]:size-3 [&_svg]:shrink-0",
    dot: "size-1.5 shrink-0 rounded-full bg-current",
    // The line is taller than the letters, or Safari cuts the tails off g, p and y.
    label: "truncate leading-4",
    remove: [
      "relative -me-1 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-70",
      touchHitArea,
      "transition-opacity duration-(--duration-fast) ease-standard hover:opacity-100",
      "[&_svg]:size-2.5",
      focusRing,
    ],
  },
  variants: {
    // In a row with other things a badge keeps its width; with truncate it gives way to them, and
    // its label ends with an ellipsis.
    truncate: { true: { root: "min-w-0 shrink", label: "min-w-0" } },
    variant: {
      default: { root: "bg-primary text-primary-foreground" },
      secondary: { root: "bg-muted text-foreground" },
      outline: { root: "border border-border bg-transparent text-foreground" },
      accent: { root: "bg-accent-subtle text-accent-text" },
      info: { root: "bg-info-subtle text-info-text" },
      success: { root: "bg-success-subtle text-success-text" },
      warning: { root: "bg-warning-subtle text-warning-text" },
      danger: { root: "bg-danger-subtle text-danger-text" },
    },
    size: {
      sm: { root: "h-4.5 px-1.5 text-[0.6875rem] leading-none" },
      md: { root: "h-5 px-2 text-xs leading-none" },
    },
  },
  defaultVariants: { variant: "default", size: "md" },
});

export interface BadgeProps extends Omit<ComponentProps<"span">, "children"> {
  variant?:
    | "default"
    | "secondary"
    | "outline"
    | "accent"
    | "info"
    | "success"
    | "warning"
    | "danger";
  /** sm is 18 px tall, md 20 px. */
  size?: "sm" | "md";
  /** A small dot before the label, in the badge's colour ("Live", "Paused"). */
  dot?: boolean;
  /** Lets a long label, such as a file path, shrink to the room there is and end with an ellipsis. The whole label shows on hover. */
  truncate?: boolean;
  /** Shows a remove button, named after the label, that calls this. */
  onRemove?: () => void;
  /** One or two words. A status badge always says its status in words, not only in colour. */
  children?: ReactNode;
}

/** The plain text inside a badge, for the remove button's name. */
export function textOf(node: ReactNode): string {
  let text = "";
  Children.forEach(node, (child) => {
    if (typeof child === "string" || typeof child === "number") text += child;
    else if (isValidElement(child))
      text += textOf((child.props as { children?: ReactNode }).children);
  });
  return text.trim();
}

/** A short label for a status, a count or a category. Only a removable badge is focusable. */
export function Badge({
  variant,
  size,
  dot = false,
  truncate = false,
  onRemove,
  className,
  children,
  ...props
}: BadgeProps) {
  const words = useWords();
  const styles = badgeStyles({ variant, size, truncate });
  const text = textOf(children);
  return (
    <span
      data-slot="badge"
      title={truncate && text ? text : undefined}
      className={styles.root({ className })}
      {...props}
    >
      {dot ? <span data-slot="badge-dot" aria-hidden="true" className={styles.dot()} /> : null}
      <span className={styles.label()}>{children}</span>
      {onRemove ? (
        <button
          type="button"
          data-slot="badge-remove"
          aria-label={words.removeThis(text)}
          className={styles.remove()}
          onClick={onRemove}
        >
          <Icon name="x" strokeWidth={3} />
        </button>
      ) : null}
    </span>
  );
}
