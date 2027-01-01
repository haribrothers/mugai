import { type ComponentProps, type ReactNode, useId, useState } from "react";
import { tv } from "#lib/tv";
import { Icon } from "#ui/icon";

/** Control heights: sm 32 px, md follows the density (32 / 38 / 44 px), lg 44 px. */
const controlHeight = {
  sm: "h-control-sm",
  md: "h-control",
  lg: "h-control-lg",
} as const;

/** On touch screens a control's hit area never goes below 44 × 44 px, whatever the density. */
const touchTarget = "pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min";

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

export const nativeSelectStyles = tv({
  slots: {
    root: "flex min-w-0 flex-col gap-1.5",
    control: "relative flex min-w-0 items-center",
    select: [
      "peer w-full min-w-0 cursor-pointer appearance-none truncate ps-3 pe-9 text-foreground",
      fieldSurface,
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard hover:border-input-hover",
      // An empty first option acts as the placeholder.
      "has-[option[value='']:checked]:text-placeholder [&_option]:text-foreground",
      fieldFocus,
      invalidField,
      disabledControl,
      touchTarget,
    ],
    chevron:
      "pointer-events-none absolute end-3 flex size-icon-sm text-muted-foreground peer-disabled:opacity-(--opacity-disabled) [&_svg]:size-full",
    error: "caption flex items-center gap-1 text-danger-text [&_svg]:size-3.5 [&_svg]:shrink-0",
  },
  variants: {
    size: {
      sm: { select: [controlHeight.sm, "text-sm"] },
      md: { select: [controlHeight.md, "text-sm"] },
      lg: { select: [controlHeight.lg, "text-base"] },
    },
  },
  defaultVariants: { size: "md" },
});

export interface NativeSelectProps extends Omit<ComponentProps<"select">, "size" | "multiple"> {
  size?: "sm" | "md" | "lg";
  /** Shows the invalid border and halo, and the error message when there is one. */
  invalid?: boolean;
  /** Shown under the select while invalid, and when a required select is submitted empty. */
  errorMessage?: ReactNode;
  /** `<option>` and `<optgroup>` elements. An option with `value=""` acts as the placeholder. */
  children?: ReactNode;
}

/**
 * The browser's own select, styled to match the other fields. It needs no JavaScript to work or
 * to submit, so it suits long, plain lists and forms that must work before the page hydrates.
 */
export function NativeSelect({
  size,
  invalid,
  errorMessage,
  className,
  children,
  onInvalid,
  onChange,
  "aria-describedby": ariaDescribedBy,
  ...props
}: NativeSelectProps) {
  const errorId = useId();
  // A required select submitted empty shows the error message in place of the browser's bubble.
  const [failed, setFailed] = useState(false);
  const showError = (invalid || failed) && errorMessage != null;
  const styles = nativeSelectStyles({ size });

  return (
    <div data-slot="native-select" className={styles.root({ className })}>
      <div className={styles.control()}>
        <select
          {...props}
          data-slot="native-select-control"
          className={styles.select()}
          aria-invalid={invalid || failed || undefined}
          aria-describedby={
            [ariaDescribedBy, showError ? errorId : undefined].filter(Boolean).join(" ") ||
            undefined
          }
          onInvalid={(event) => {
            onInvalid?.(event);
            if (errorMessage == null) return;
            event.preventDefault();
            setFailed(true);
            if (!focusTaken) {
              focusTaken = true;
              event.currentTarget.focus();
              queueMicrotask(() => {
                focusTaken = false;
              });
            }
          }}
          onChange={(event) => {
            onChange?.(event);
            if (event.currentTarget.validity.valid) setFailed(false);
          }}
        >
          {children}
        </select>
        <span className={styles.chevron()}>
          <ChevronIcon />
        </span>
      </div>
      {showError ? (
        <p id={errorId} data-slot="native-select-error" className={styles.error()}>
          <ErrorIcon />
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

/** Only the first invalid control of one form check takes focus, as the browser does. */
let focusTaken = false;

function ChevronIcon() {
  return <Icon name="chevron-down" />;
}

function ErrorIcon() {
  return <Icon name="circle-x" />;
}
