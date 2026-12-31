import {
  ArrowDown,
  ArrowUp,
  AtSign,
  CalendarDays,
  CircleDot,
  Eye,
  EyeOff,
  Link2,
  type LucideIcon,
  MoreHorizontal,
  NotebookPen,
  Phone,
  RectangleEllipsis,
  SquareCheck,
  TextCursorInput,
  Timer,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Checkbox } from "#ui/checkbox";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub } from "#ui/dropdown-menu";
import { IconButton } from "./icon-button";
import {
  PasswordGenerator,
  type PasswordGeneratorProps,
  PasswordStrength,
  type StrengthLevel,
} from "./password-generator";

/** The nine types a field can have, in the order of the menu. */
export const vaultFieldTypes = [
  "text",
  "hidden",
  "otp",
  "long",
  "url",
  "email",
  "phone",
  "date",
  "check",
] as const;
export type VaultFieldType = (typeof vaultFieldTypes)[number];

export interface VaultField {
  id: string;
  /** The person's own word for it. */
  label: string;
  type: VaultFieldType;
  /** What it holds. Empty: nothing yet. Left out: there is something, and it is covered. */
  value?: string;
  /** A long text that holds a key or codes, so it is covered as well. */
  hidden?: boolean;
  /** How strong it is, for a password. */
  level?: StrengthLevel;
}

const icons: Record<VaultFieldType, LucideIcon> = {
  text: TextCursorInput,
  hidden: RectangleEllipsis,
  otp: Timer,
  long: NotebookPen,
  url: Link2,
  email: AtSign,
  phone: Phone,
  date: CalendarDays,
  check: SquareCheck,
};
const modes = { email: "email", phone: "tel", url: "url" } as const;

/** Whether a field is covered until somebody asks for it. */
export const isCovered = (f: VaultField) =>
  f.type === "hidden" || f.type === "otp" || (f.type === "long" && Boolean(f.hidden));

/** The nine types, as lines of a menu. */
export function VaultFieldItems({ onPick }: { onPick: (type: VaultFieldType) => void }) {
  const words = useWords().vault.fields;
  return vaultFieldTypes.map((type) => {
    const Icon = icons[type];
    const [name, hint] = words[type];
    return (
      <DropdownMenuItem key={type} label={name} icon={<Icon size={15} />} onClick={() => onPick(type)}>
        <span className="flex w-full items-baseline justify-between gap-6">
          {name}
          {hint && <span className="text-meta text-muted-foreground">{hint}</span>}
        </span>
      </DropdownMenuItem>
    );
  });
}

const box =
  "min-w-0 flex-1 bg-transparent outline-none placeholder:text-placeholder focus-visible:outline-none";
const dots = "••••••••••••";

export interface VaultFormProps {
  fields: readonly VaultField[];
  onChange: (fields: VaultField[]) => void;
  /** Somebody wants to see a covered value while they change it. Give the field its value then. */
  onShow: (id: string) => void;
  make: PasswordGeneratorProps["make"];
}
/** Every value of an entry as a form. */
export function VaultForm({ fields, onChange, onShow, make }: VaultFormProps) {
  const words = useWords();
  const says = words.vault;
  const [shut, setShut] = useState<readonly string[]>([]);
  const cover = (id: string, on: boolean) => setShut((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
  const set = (id: string, change: Partial<VaultField>) =>
    onChange(fields.map((f) => (f.id === id ? { ...f, ...change } : f)));
  const shift = (from: number, by: number) => {
    const next = [...fields];
    next.splice(from + by, 0, ...next.splice(from, 1));
    onChange(next);
  };
  return (
    <ul className="mt-5 grid gap-2">
      {fields.map((f, i) => {
        const Icon = icons[f.type];
        const secret = isCovered(f);
        const covered = secret && (f.value === undefined || shut.includes(f.id));
        const value = f.value ?? "";
        const name = f.label || says.value;
        const mono = secret && "font-mono text-mono";
        const field = { "aria-label": name, spellCheck: false, value } as const;
        return (
          <li key={f.id} className="flex items-start gap-1">
            <div className="min-w-0 flex-1 rounded-control border border-input bg-surface px-3 py-1.5 transition-colors focus-within:border-ring">
              <div className="flex items-center gap-1.5 text-meta text-muted-foreground">
                <Icon size={12} aria-hidden="true" />
                <input
                  data-label={f.id}
                  value={f.label}
                  onChange={(e) => set(f.id, { label: e.target.value })}
                  aria-label={says.fieldName}
                  placeholder={says.nameField}
                  className={cn(box, "mt-[calc(1lh-1.5rem)] h-6 pt-[calc(1.5rem-1lh)]")}
                />
                {f.type === "hidden" && <PasswordStrength level={f.level ?? 0} />}
              </div>
              <div className="flex min-h-7 items-center gap-1">
                {f.type === "check" ? (
                  <Checkbox
                    checked={Boolean(value)}
                    onCheckedChange={(on) => set(f.id, { value: on ? "yes" : "" })}
                    aria-label={name}
                  />
                ) : f.type === "long" && !covered ? (
                  <textarea
                    {...field}
                    rows={Math.min(10, Math.max(3, value.split("\n").length))}
                    onChange={(e) => set(f.id, { value: e.target.value })}
                    className={cn(box, "resize-y py-1", mono)}
                  />
                ) : (
                  <input
                    {...field}
                    type={covered ? "password" : f.type === "date" ? "date" : "text"}
                    readOnly={covered && f.type === "long"}
                    inputMode={f.type in modes ? modes[f.type as keyof typeof modes] : undefined}
                    onChange={(e) => set(f.id, { value: e.target.value })}
                    autoComplete="off"
                    placeholder={
                      f.value === undefined
                        ? dots
                        : f.type === "otp"
                          ? says.setupKey
                          : f.type === "url"
                            ? says.address
                            : undefined
                    }
                    className={cn(box, "h-7", mono)}
                  />
                )}
                {secret && f.value !== "" && (
                  <IconButton
                    label={covered ? words.secret.showThis(name) : words.secret.hideThis(name)}
                    onClick={() => {
                      if (f.value === undefined) onShow(f.id);
                      cover(f.id, !covered);
                    }}
                  >
                    {covered ? <Eye size={15} /> : <EyeOff size={15} />}
                  </IconButton>
                )}
                {f.type === "hidden" && (
                  <PasswordGenerator
                    make={make}
                    onUse={(made) => {
                      set(f.id, { value: made });
                      cover(f.id, false);
                    }}
                  />
                )}
              </div>
            </div>
            <DropdownMenu
              align="end"
              trigger={
                <button
                  type="button"
                  aria-label={says.options(f.label)}
                  className="mt-3 grid size-7 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-hover hover:text-foreground"
                >
                  <MoreHorizontal size={15} />
                </button>
              }
            >
              <DropdownMenuSub label={says.type} icon={<CircleDot size={15} />}>
                {vaultFieldTypes.map((type) => {
                  const Kind = icons[type];
                  return (
                    <DropdownMenuItem
                      key={type}
                      icon={<Kind size={15} />}
                      onClick={() => set(f.id, { type })}
                    >
                      {says.fields[type][0]}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuSub>
              <DropdownMenuItem icon={<ArrowUp size={15} />} disabled={!i} onClick={() => shift(i, -1)}>
                {says.up}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<ArrowDown size={15} />}
                disabled={i === fields.length - 1}
                onClick={() => shift(i, 1)}
              >
                {says.down}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                icon={<Trash2 size={15} />}
                variant="destructive"
                onClick={() => onChange(fields.filter((x) => x.id !== f.id))}
              >
                {says.removeField}
              </DropdownMenuItem>
            </DropdownMenu>
          </li>
        );
      })}
    </ul>
  );
}
