import { Input as InputPrimitive } from "@base-ui/react/input";
import {
  type ChangeEvent,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { tv } from "#lib/tv";
import { useWords } from "#lib/words";
import { Icon } from "#ui/icon";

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
 * The control style every field shares: text fields, select triggers, comboboxes and pickers draw
 * their corners, border, fill and shadow from the --field-* tokens, which fall back to the control
 * tokens and then to the Flat values. A look sets the tokens once (outline, filled, or filled with
 * a bottom rule) and every field follows; no field has a variant for a look.
 */
const fieldSurface =
  "rounded-[var(--field-radius,var(--radius-control))] border-[length:var(--field-border-width,var(--border-width-control,1px))] border-[color:var(--field-border-color,var(--border-color-control,var(--input)))] bg-[var(--field-bg,var(--surface))] shadow-[shadow:var(--field-shadow,0_0_#0000)]";

/**
 * Keyboard and pointer focus on a field: the border turns ring-coloured and the focus halo
 * (--field-focus-halo) joins the field's shadow in one box-shadow list, also on an invalid field,
 * which shows its danger border again once focus leaves. At rest the ring slot holds an empty
 * inset shadow, so the halo's inset edge fades in instead of jumping.
 */
const fieldFocus =
  "outline-none [--tw-ring-shadow:inset_0_0_#0000] focus:border-ring focus:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))] focus:aria-invalid:border-ring focus:aria-invalid:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))]";

/** An invalid field: the danger border and the invalid halo (--field-invalid-halo), in both modes. */
const invalidField =
  "[--tw-ring-shadow:inset_0_0_#0000] aria-invalid:border-danger aria-invalid:[--tw-ring-shadow:var(--field-invalid-halo,var(--invalid-halo))]";

/**
 * A disabled control: 50 % opacity and no hover. The control also keeps a cue besides opacity:
 * its label text, and aria-disabled when it stays focusable.
 */
const disabledControl =
  "disabled:pointer-events-none disabled:opacity-(--opacity-disabled) aria-disabled:pointer-events-none aria-disabled:opacity-(--opacity-disabled)";

export const inputStyles = tv({
  slots: {
    root: "relative flex w-full items-center",
    input: [
      "peer w-full min-w-0 px-3 text-foreground text-sm",
      fieldSurface,
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
      "placeholder:text-placeholder hover:border-input-hover",
      "disabled:cursor-not-allowed disabled:bg-muted",
      "[&::-webkit-search-cancel-button]:appearance-none",
      fieldFocus,
      invalidField,
      disabledControl,
      touchTarget,
    ],
    start:
      "pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-muted-foreground peer-disabled:opacity-(--opacity-disabled) [&_svg]:size-icon-md",
    end: "absolute inset-y-0 end-0 flex items-center gap-1 pe-1.5 text-muted-foreground peer-disabled:pointer-events-none peer-disabled:opacity-(--opacity-disabled) [&_svg]:size-icon-md",
    button: [
      "relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-badge text-muted-foreground",
      touchHitArea,
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover hover:text-foreground",
      "[&_svg]:size-icon-md",
      focusRing,
    ],
  },
  variants: {
    size: {
      sm: { input: controlHeight.sm, button: "size-6" },
      md: { input: controlHeight.md },
      lg: { input: `${controlHeight.lg} text-base` },
    },
    hasStart: {
      true: { input: "ps-9" },
      false: {},
    },
    hasEnd: {
      true: { input: "pe-9" },
      false: {},
    },
  },
  defaultVariants: { size: "md", hasStart: false, hasEnd: false },
});

export interface InputProps extends Omit<ComponentProps<"input">, "size"> {
  /** sm 32 px, md follows the density (38 px by default), lg 44 px. */
  size?: "sm" | "md" | "lg";
  /** Marks the value as invalid: aria-invalid, the danger border and the invalid halo. */
  invalid?: boolean;
  /** An icon or text inside the start of the field, such as a search icon. */
  start?: ReactNode;
  /** Content inside the end of the field, such as a keyboard hint or a unit. */
  end?: ReactNode;
  /** Shows a Clear button while there is a value. */
  clearable?: boolean;
}

function ClearIcon() {
  return <Icon name="x" />;
}

function EyeIcon({ off }: { off: boolean }) {
  return off ? <Icon name="eye-off" /> : <Icon name="eye" />;
}

/** Sets the value as typing would, so React's onChange runs for controlled and uncontrolled inputs. */
function setInputValue(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/** A single line of text, with optional start and end content, a Clear button and password reveal. */
export function Input({
  size,
  invalid,
  start,
  end,
  clearable = false,
  type = "text",
  className,
  ref,
  value,
  defaultValue,
  onChange,
  onKeyDown,
  ...props
}: InputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [filledState, setFilled] = useState(() => String(value ?? defaultValue ?? "") !== "");
  const filled = value !== undefined ? String(value) !== "" : filledState;
  const password = type === "password";
  const showClear = clearable && filled && !props.disabled && !props.readOnly;
  const hasEnd = Boolean(end) || clearable || password;
  const styles = inputStyles({ size, hasStart: Boolean(start), hasEnd });

  // The text never runs under the end content, however wide it is.
  useLayoutEffect(() => {
    const input = inputRef.current;
    const endSlot = endRef.current;
    if (!input || !endSlot || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      input.style.paddingInlineEnd = `${endSlot.offsetWidth + 4}px`;
    });
    observer.observe(endSlot);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const input = inputRef.current;
    if (!input || input.labels?.length || input.title) return;
    if (input.getAttribute("aria-label") || input.getAttribute("aria-labelledby")) return;
    console.warn(
      "Input: placeholders are not labels. Give the input a Label (or wrap it in a Field) or an aria-label.",
    );
  }, []);

  const words = useWords();
  const clear = () => {
    const input = inputRef.current;
    if (!input) return;
    setInputValue(input, "");
    input.focus();
  };

  return (
    <span data-slot="input" className={styles.root({ className })}>
      <InputPrimitive
        ref={(node: HTMLInputElement | null) => {
          inputRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        type={password && revealed ? "text" : type}
        value={value}
        defaultValue={defaultValue}
        className={styles.input()}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          setFilled(event.currentTarget.value !== "");
          onChange?.(event);
        }}
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
          onKeyDown?.(event);
          // Esc clears a search field; a second Esc reaches whatever is around it.
          if (event.defaultPrevented || event.key !== "Escape" || type !== "search") return;
          if (event.currentTarget.value === "") return;
          event.preventDefault();
          event.stopPropagation();
          clear();
        }}
        {...props}
        aria-invalid={invalid ? true : props["aria-invalid"]}
      />
      {start ? <span className={styles.start()}>{start}</span> : null}
      {hasEnd ? (
        <span ref={endRef} className={styles.end()}>
          {end}
          {showClear ? (
            <button type="button" aria-label={words.clear} className={styles.button()} onClick={clear}>
              <ClearIcon />
            </button>
          ) : null}
          {password ? (
            <button
              type="button"
              aria-label={revealed ? words.hidePassword : words.showPassword}
              disabled={props.disabled}
              className={styles.button()}
              onClick={() => setRevealed((shown) => !shown)}
            >
              <EyeIcon off={revealed} />
            </button>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
