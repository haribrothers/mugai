import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { type HTMLAttributes, type ReactNode, useId } from "react";
import { tv } from "#lib/tv";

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
 * A disabled control: 50 % opacity and no hover. The control also keeps a cue besides opacity:
 * its label text, and aria-disabled when it stays focusable.
 */
const disabledControl =
  "disabled:pointer-events-none disabled:opacity-(--opacity-disabled) aria-disabled:pointer-events-none aria-disabled:opacity-(--opacity-disabled)";

/** Tabs indicator, segmented-control highlight, switch thumb: how long the move takes, and its easing. */
const indicatorTiming =
  "duration-[var(--indicator-duration,var(--duration-base))] ease-[var(--indicator-ease,var(--ease-standard))]";

export const switchStyles = tv({
  slots: {
    field: ["group/field inline-flex cursor-pointer select-none items-center gap-3", touchTarget],
    root: [
      "group/switch relative inline-flex shrink-0 cursor-pointer items-center rounded-full p-0.5",
      "bg-switch-off aria-checked:bg-primary",
      "transition-colors duration-(--duration-fast) ease-standard",
      focusRing,
      disabledControl,
      touchHitArea,
    ],
    thumb: [
      "pointer-events-none block rounded-full bg-surface shadow-segment dark:bg-foreground",
      "group-aria-checked/switch:bg-primary-foreground",
      // Slides across over --indicator-duration with --indicator-ease, and while pressed widens to
      // --switch-thumb-stretch (1, none, by default) towards where it goes; with reduced motion it
      // moves at once and keeps its size.
      "transition-transform motion-reduce:transition-none",
      indicatorTiming,
      "origin-left group-aria-checked/switch:origin-right rtl:origin-right rtl:group-aria-checked/switch:origin-left",
      "motion-safe:group-active/switch:[scale:var(--switch-thumb-stretch,1)_1]",
    ],
    text: "flex min-w-0 flex-col group-data-disabled/field:opacity-(--opacity-disabled)",
    label: "font-medium text-foreground text-sm",
    description: "text-muted-foreground text-xs",
  },
  variants: {
    size: {
      sm: {
        root: "h-4 w-7",
        thumb:
          "size-3 group-aria-checked/switch:translate-x-3 rtl:group-aria-checked/switch:-translate-x-3",
      },
      md: {
        root: "h-5 w-9",
        thumb:
          "size-4 group-aria-checked/switch:translate-x-4 rtl:group-aria-checked/switch:-translate-x-4",
      },
    },
    described: {
      true: { field: "flex w-full flex-row-reverse justify-between" },
      false: {},
    },
  },
  defaultVariants: { size: "md", described: false },
});

export interface SwitchProps
  extends Omit<
    HTMLAttributes<HTMLElement>,
    "onChange" | "defaultChecked" | "defaultValue" | "children" | "color"
  > {
  /** Whether the switch is on. Leave it out (or use `defaultChecked`) for an uncontrolled switch. */
  checked?: boolean;
  defaultChecked?: boolean;
  /** Runs as soon as the switch turns on or off: the change applies right away, with no save step. */
  onCheckedChange?: (checked: boolean) => void;
  /** sm is 28 × 16 px, md is 36 × 20 px. */
  size?: "sm" | "md";
  /** The visible label. It names the switch, and clicking it toggles the switch. */
  label?: ReactNode;
  /** A line under the label. The switch then sits at the end of the row. */
  description?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  /** Submits the switch with its form under this name. */
  name?: string;
  /** The value submitted while the switch is on. */
  value?: string;
}

/** Turns a setting on or off right away. Space toggles it. */
export function Switch({
  checked,
  defaultChecked,
  onCheckedChange,
  size,
  label,
  description,
  className,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...props
}: SwitchProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const styles = switchStyles({ size, described: Boolean(description) });
  const control = (
    <BaseSwitch.Root
      {...props}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={(next) => onCheckedChange?.(next)}
      aria-labelledby={label ? labelId : labelledBy}
      aria-describedby={description ? descriptionId : describedBy}
      data-slot="switch"
      className={styles.root({ className: label ? undefined : className })}
    >
      <BaseSwitch.Thumb className={styles.thumb()} />
    </BaseSwitch.Root>
  );
  if (!label) return control;
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the switch inside is the labelled control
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
  );
}
