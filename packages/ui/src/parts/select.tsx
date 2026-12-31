import { ChevronDown } from "lucide-react";
import { cn } from "#lib/utils";

export interface SelectProps {
  /** The value of the picked choice. */
  value: string;
  onChange: (value: string) => void;
  /** Pairs of value and name, in the order they show. */
  options: readonly (readonly [string, string])[];
  /** What is being picked, for a screen reader. */
  label: string;
  disabled?: boolean;
  /** Its width, such as "w-44" on a settings line or "w-full" in a form. */
  className?: string;
}
/** A short list to choose from. The browser's own list opens, so it works the same by touch and by keyboard. */
export function Select({ value, onChange, options, label, disabled, className }: SelectProps) {
  return (
    <span
      className={cn(
        "relative inline-flex h-8 min-w-36 shrink-0 items-center rounded-control border border-input bg-surface transition-colors hover:border-input-hover has-focus-visible:border-ring has-focus-visible:shadow-focus-halo has-disabled:pointer-events-none has-disabled:opacity-(--opacity-disabled) pointer-coarse:h-touch-min",
        className,
      )}
    >
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="size-full cursor-pointer appearance-none truncate rounded-control bg-transparent pr-8 pl-2.5 text-ui outline-none focus-visible:outline-none"
      >
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <ChevronDown
        size={13}
        className="pointer-events-none absolute right-2.5 text-muted-foreground"
        aria-hidden="true"
      />
    </span>
  );
}
