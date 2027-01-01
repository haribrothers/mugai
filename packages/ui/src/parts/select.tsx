import { cn } from "#lib/utils";
import { NativeSelect } from "#ui/native-select";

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
    <NativeSelect
      size="sm"
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={cn("inline-flex min-w-36 shrink-0", className)}
    >
      {options.map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </NativeSelect>
  );
}
