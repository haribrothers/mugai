import { type ComponentProps, useEffect, useState } from "react";
import { tv } from "#lib/tv";
import { useWords } from "#lib/words";

/** One turn of the spinner. Added to the document once, however many spinners render. */
export const spinKeyframes = "@keyframes kolam-spin{to{transform:rotate(1turn)}}";

export const spinnerStyles = tv({
  slots: {
    root: "inline-flex items-center gap-2 align-middle text-muted-foreground",
    // A turn takes about a second; with reduced motion it keeps turning, three times slower, so
    // "working" still shows.
    icon: [
      "shrink-0 animate-[kolam-spin_calc(var(--duration-slower)*2)_linear_infinite]",
      "motion-reduce:animate-[kolam-spin_calc(var(--duration-slower)*6)_linear_infinite]",
    ],
    label: "text-sm",
  },
  variants: {
    size: {
      sm: { icon: "size-3.5" },
      md: { icon: "size-4.5" },
      lg: { icon: "size-6" },
    },
  },
  defaultVariants: { size: "md" },
});

export interface SpinnerProps extends Omit<ComponentProps<"span">, "children"> {
  /** sm 14 px, md 18 px, lg 24 px. */
  size?: "sm" | "md" | "lg";
  /** What is loading, for screen readers ("Loading members…"). Without it: "Loading", in the language in use. */
  label?: string;
  /** Show the label next to the spinner; otherwise it is visually hidden. */
  showLabel?: boolean;
  /** Milliseconds before the spinner appears, so fast loads never flash it. Default 300. */
  delay?: number;
}

/** How long a spinner waits before it appears. */
export const SPINNER_DELAY = 300;

/**
 * Shows that something is loading for an unknown, short time. It waits `delay` ms (300 by
 * default) before it appears, so a load that ends sooner never shows it.
 */
export function Spinner({
  size,
  label,
  showLabel = false,
  delay = SPINNER_DELAY,
  className,
  ...props
}: SpinnerProps) {
  const words = useWords();
  const [shown, setShown] = useState(delay <= 0);

  useEffect(() => {
    if (delay <= 0) {
      setShown(true);
      return;
    }
    const timer = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  if (!shown) return null;
  const styles = spinnerStyles({ size });
  return (
    <span role="status" data-slot="spinner" className={styles.root({ className })} {...props}>
      <style href="kolam-spin" precedence="kolam">
        {spinKeyframes}
      </style>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        data-motion-essential=""
        className={styles.icon()}
      >
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
        <path
          d="M21 12a9 9 0 0 0-9-9"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className={showLabel ? styles.label() : "sr-only"}>{label ?? words.loading}</span>
    </span>
  );
}
