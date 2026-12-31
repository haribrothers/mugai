import { Check, ChevronDown } from "lucide-react";
import type { Role } from "#lib/types";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { DropdownMenu, DropdownMenuItem } from "#ui/dropdown-menu";

export interface RolePickerProps {
  value: Role;
  onChange: (role: Role) => void;
  /** The roles this person may give. Leave out what they can't. */
  options: readonly Role[];
  /** What a screen reader says before the role: "What Ravi Menon is". */
  label: string;
  /** Shows only the word. */
  disabled?: boolean;
  className?: string;
}
/** Picks what somebody is in the team, with a line about what that means. */
export function RolePicker({ value, onChange, options, label, disabled, className }: RolePickerProps) {
  const { roles } = useWords();
  if (disabled)
    return <span className={cn("px-2.5 text-muted-foreground", className)}>{roles[value].name}</span>;
  return (
    <DropdownMenu
      align="end"
      className="w-72"
      trigger={
        <button
          type="button"
          aria-label={`${label}: ${roles[value].name}`}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-control px-2.5 hover:bg-hover pointer-coarse:h-touch-min",
            className,
          )}
        >
          {roles[value].name}
          <ChevronDown size={13} className="text-muted-foreground" />
        </button>
      }
    >
      {options.map((role) => (
        <DropdownMenuItem key={role} label={roles[role].name} onClick={() => onChange(role)}>
          <span className="flex w-full items-start gap-3 py-0.5">
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{roles[role].name}</span>
              <span className="block text-meta text-pretty text-muted-foreground">{roles[role].note}</span>
            </span>
            {role === value && <Check size={15} className="mt-0.5 shrink-0" />}
          </span>
        </DropdownMenuItem>
      ))}
    </DropdownMenu>
  );
}
