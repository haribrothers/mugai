import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { type HTMLAttributes, type ReactNode, useId } from "react";
import { tv } from "#lib/tv";
import { Icon } from "#ui/icon";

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

/** An invalid checkbox or radio: the danger border and the invalid halo, in both modes. */
const invalidControl = "aria-invalid:border-danger aria-invalid:shadow-invalid-halo";

/**
 * A disabled control: 50 % opacity and no hover. The control also keeps a cue besides opacity:
 * its label text, and aria-disabled when it stays focusable.
 */
const disabledControl =
  "disabled:pointer-events-none disabled:opacity-(--opacity-disabled) aria-disabled:pointer-events-none aria-disabled:opacity-(--opacity-disabled)";

export const checkboxStyles = tv({
  slots: {
    field: [
      "group/field inline-flex cursor-pointer select-none items-start gap-2.5",
      touchTarget,
      "pointer-coarse:py-3",
    ],
    root: [
      "group/checkbox peer relative mt-px inline-flex size-4.5 shrink-0 cursor-pointer items-center justify-center",
      "rounded-xs border-[length:var(--checkbox-border-width,var(--border-width-control,1px))] border-[color:var(--checkbox-border-color,var(--border-color-control,var(--input)))] bg-surface text-primary-foreground hover:border-input-hover",
      "aria-checked:border-primary aria-checked:bg-primary aria-[checked=mixed]:border-primary aria-[checked=mixed]:bg-primary",
      "transition-colors duration-(--duration-fast) ease-standard",
      focusRing,
      invalidControl,
      disabledControl,
      touchHitArea,
      // Boxes in neighbouring table rows line up, so their touch areas never overlap.
      "pointer-coarse:align-middle",
    ],
    indicator: "flex items-center justify-center [&_svg]:size-3.5",
    // The tick draws on over --check-draw-duration (--duration-fast; 0ms shows it at once); with
    // reduced motion it fades in at --duration-fast instead. The dash is 25 units, longer than any
    // pack's tick on its 24-unit grid, so the whole line draws; filled ticks simply appear.
    check: [
      "hidden group-aria-checked/checkbox:block",
      "[&_path]:[stroke-dasharray:25] [&_path]:transition-[stroke-dashoffset] [&_path]:duration-[var(--check-draw-duration,var(--duration-fast))] [&_path]:ease-enter",
      "motion-safe:[&_path]:starting:[stroke-dashoffset:25]",
      "motion-reduce:[&_path]:transition-opacity motion-reduce:[&_path]:duration-(--duration-fast) motion-reduce:[&_path]:starting:opacity-0",
    ],
    dash: "hidden group-aria-[checked=mixed]/checkbox:block",
    text: "flex min-w-0 flex-col gap-0.5 group-data-disabled/field:opacity-(--opacity-disabled)",
    label: "text-foreground text-sm leading-5",
    description: "text-muted-foreground text-xs",
    error:
      "mt-1.5 flex items-center gap-1.5 text-danger-text text-xs [&_svg]:size-3.5 [&_svg]:shrink-0",
  },
  variants: {
    variant: {
      default: {},
      card: {
        field: [
          "flex min-h-touch-min w-full rounded-control border-[length:var(--border-width-surface,1px)] border-[color:var(--border-color-surface,var(--border))] bg-surface p-3",
          "hover:bg-hover has-aria-checked:border-primary has-aria-[checked=mixed]:border-primary",
          "transition-colors duration-(--duration-fast) ease-standard",
        ],
        label: "font-medium",
      },
    },
  },
  defaultVariants: { variant: "default" },
});

export interface CheckboxProps
  extends Omit<
    HTMLAttributes<HTMLElement>,
    "onChange" | "defaultChecked" | "defaultValue" | "children" | "color"
  > {
  /** Ticked, unticked, or "indeterminate" for a parent row whose children are only partly ticked. */
  checked?: boolean | "indeterminate";
  defaultChecked?: boolean;
  /** Runs with the new state. Clicking an indeterminate box ticks it. */
  onCheckedChange?: (checked: boolean) => void;
  /** Marks the box invalid (aria-invalid and the danger border). */
  invalid?: boolean;
  /** An error under the box, such as "Accept to continue". It also marks the box invalid. */
  error?: ReactNode;
  /** The visible label. It names the checkbox, and clicking it toggles the box. */
  label?: ReactNode;
  /** A line under the label. */
  description?: ReactNode;
  /** `card` makes the whole bordered row clickable, at least 44 px tall. */
  variant?: "default" | "card";
  disabled?: boolean;
  required?: boolean;
  /** Submits the checkbox with its form under this name. */
  name?: string;
  /** The value submitted while the box is ticked. */
  value?: string;
}

function Marks({ check, dash }: { check: string; dash: string }) {
  return (
    <>
      <Icon name="check" strokeWidth={3} className={check} />
      <Icon name="minus" strokeWidth={3} className={dash} />
    </>
  );
}

function ErrorIcon() {
  return <Icon name="circle-x" />;
}

/** Turns one option on or off, or shows a parent row as partly ticked. Space toggles it. */
export function Checkbox({
  checked,
  defaultChecked,
  onCheckedChange,
  invalid,
  error,
  label,
  description,
  variant,
  className,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...props
}: CheckboxProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const styles = checkboxStyles({ variant });
  const describedByIds =
    [description ? descriptionId : describedBy, error ? errorId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;
  const control = (
    <BaseCheckbox.Root
      {...props}
      checked={checked === undefined ? undefined : checked === true}
      indeterminate={checked === "indeterminate"}
      defaultChecked={defaultChecked}
      onCheckedChange={(next) => onCheckedChange?.(next)}
      aria-invalid={invalid || Boolean(error) || undefined}
      aria-labelledby={label ? labelId : labelledBy}
      aria-describedby={describedByIds}
      data-slot="checkbox"
      className={styles.root({ className: label ? undefined : className })}
    >
      <BaseCheckbox.Indicator keepMounted className={styles.indicator()}>
        <Marks check={styles.check()} dash={styles.dash()} />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
  const field = label ? (
    // biome-ignore lint/a11y/noLabelWithoutControl: the checkbox inside is the labelled control
    <label className={styles.field({ className })} data-disabled={props.disabled || undefined}>
      {control}
      <span className={styles.text()}>
        <span id={labelId} className={styles.label()}>
          {label}
        </span>
        {description ? (
          <span id={descriptionId} className={styles.description()}>
            {description}
          </span>
        ) : null}
      </span>
    </label>
  ) : (
    control
  );
  // The error sits beside the field, so the box keeps its place in the tree (and its focus).
  return (
    <>
      {field}
      {error ? (
        <p id={errorId} className={styles.error()}>
          <ErrorIcon />
          {error}
        </p>
      ) : null}
    </>
  );
}
