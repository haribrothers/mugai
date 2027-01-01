import { type ComponentProps, useEffect, useRef, useState } from "react";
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

/**
 * A disabled control: 50 % opacity and no hover. The control also keeps a cue besides opacity:
 * its label text, and aria-disabled when it stays focusable.
 */
const disabledControl =
  "disabled:pointer-events-none disabled:opacity-(--opacity-disabled) aria-disabled:pointer-events-none aria-disabled:opacity-(--opacity-disabled)";

export const copyButtonStyles = tv({
  slots: {
    root: "relative inline-flex shrink-0 align-middle",
    button: [
      "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 rounded-badge font-medium text-muted-foreground text-xs",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-muted hover:text-foreground active:bg-muted-hover",
      "data-copied:bg-success-subtle data-copied:text-success-text",
      "[&_svg]:size-icon-sm [&_svg]:shrink-0 [&_svg]:pointer-events-none",
      focusRing,
      disabledControl,
      touchHitArea,
    ],
    check: "text-success",
    // Over the button and the text before it, so the confirmation never moves the text.
    pill: "pointer-events-none absolute inset-y-0 end-0 flex items-center gap-1 rounded-badge bg-success-subtle px-2 text-success-text",
    message:
      "absolute end-0 top-full z-(--z-tooltip) mt-1 w-max max-w-64 rounded-badge border-[length:var(--overlay-border-width,var(--border-width-surface,1px))] border-[color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] bg-[var(--overlay-bg,var(--popover))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--overlay-filter,none)] px-2 py-1.5 text-foreground text-xs",
    fallback:
      "mt-1.5 block w-full rounded-badge border-[length:var(--field-border-width,var(--border-width-control,1px))] border-[color:var(--field-border-color,var(--border-color-control,var(--input)))] bg-[var(--field-bg,var(--surface))] px-1.5 py-0.5 font-mono text-xs",
  },
  variants: {
    variant: {
      default: { button: "border border-border bg-surface" },
      inline: { button: "bg-transparent" },
    },
    size: {
      sm: { button: "h-chip min-w-chip" },
      md: { button: "h-control-sm min-w-control-sm" },
    },
    withLabel: {
      true: { button: "px-2.5" },
      false: { button: "px-0" },
    },
  },
  defaultVariants: { variant: "default", size: "md", withLabel: false },
});

export interface CopyButtonProps
  extends Omit<ComponentProps<"button">, "value" | "onCopy" | "children"> {
  /** The exact text to put on the clipboard. */
  value: string;
  /** A visible label beside the icon, such as "Copy". Without it the button shows only the icon. */
  label?: string;
  /** Puts the value on the clipboard. Left out, the browser does it. */
  write?: (value: string) => void | Promise<void>;
  /** Called with the value after it reaches the clipboard. */
  onCopy?: (value: string) => void;
  /** sm 28 px, md 32 px. */
  size?: "sm" | "md";
  /** inline: borderless, for use inside an input or a code block. */
  variant?: "default" | "inline";
}

/** How long "Copied" shows before the button returns to idle: two seconds. */
const CONFIRM_FOR = 2000;

function CopyIcon() {
  return <Icon name="copy" />;
}

function CheckIcon({ className }: { className?: string }) {
  return <Icon name="check" strokeWidth={2.5} className={className} />;
}

/**
 * Selects the value where the person can see it: an input or textarea holding it, or the text
 * next to the button. Returns false when the value is nowhere nearby.
 */
function selectNearby(root: HTMLElement, value: string): boolean {
  let scope = root.parentElement;
  for (let depth = 0; scope && depth < 4; depth += 1, scope = scope.parentElement) {
    for (const field of scope.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "input, textarea",
    )) {
      if (!root.contains(field) && field.value === value) {
        field.focus();
        field.select();
        return true;
      }
    }
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const index = node.textContent?.indexOf(value) ?? -1;
      if (index < 0 || root.contains(node)) continue;
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + value.length);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      return true;
    }
  }
  return false;
}

/** Copies a value and confirms it for two seconds. If copying fails, it selects the text instead. */
export function CopyButton({
  value,
  label,
  write,
  onCopy,
  size,
  variant,
  className,
  onClick,
  type,
  ...props
}: CopyButtonProps) {
  const words = useWords();
  const rootRef = useRef<HTMLSpanElement>(null);
  const fallbackRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [showFallback, setShowFallback] = useState(false);
  const styles = copyButtonStyles({ size, variant, withLabel: Boolean(label) });

  useEffect(() => () => clearTimeout(timer.current), []);

  // The failure message stays until the person clicks elsewhere or presses Esc.
  useEffect(() => {
    if (status !== "failed") return;
    const dismiss = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      if (event.type === "pointerdown" && rootRef.current?.contains(event.target as Node)) return;
      setStatus("idle");
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, [status]);

  useEffect(() => {
    if (status === "failed" && showFallback) fallbackRef.current?.select();
  }, [status, showFallback]);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      if (write) await write(value);
      // Insecure (http) pages have no clipboard API; that takes the fallback path below.
      else if (!navigator.clipboard?.writeText) throw new Error("No clipboard");
      else await navigator.clipboard.writeText(value);
      setStatus("copied");
      onCopy?.(value);
      timer.current = setTimeout(() => setStatus("idle"), CONFIRM_FOR);
    } catch {
      const root = rootRef.current;
      setShowFallback(!(root && selectNearby(root, value)));
      setStatus("failed");
    }
  };

  // States demos force the confirmation with data-state-copied, like the other data-state-* hooks.
  const copied = status === "copied" || "data-state-copied" in props;
  return (
    <span ref={rootRef} data-slot="copy-button" className={styles.root({ className })}>
      <button
        type={type ?? "button"}
        data-copied={copied ? "" : undefined}
        className={styles.button()}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) void copy();
        }}
        {...props}
      >
        {label ? (
          <>
            {copied ? <CheckIcon className={styles.check()} /> : <CopyIcon />}
            {copied ? words.copied : label}
          </>
        ) : (
          <>
            <CopyIcon />
            {copied ? (
              <span className={styles.pill()}>
                <CheckIcon className={styles.check()} />
                {words.copied}
              </span>
            ) : (
              <span className="sr-only">{words.copy}</span>
            )}
          </>
        )}
      </button>
      {/* Announces "Copied" once, politely; shows the failure message where it can be read. */}
      <span role="status" className={status === "failed" ? styles.message() : "sr-only"}>
        {copied ? words.copied : null}
        {status === "failed" ? words.notCopied : null}
        {status === "failed" && showFallback ? (
          <input
            ref={fallbackRef}
            readOnly
            value={value}
            aria-label={words.textToCopy}
            className={styles.fallback()}
          />
        ) : null}
      </span>
    </span>
  );
}
