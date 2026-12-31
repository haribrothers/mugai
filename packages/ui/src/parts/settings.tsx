import { type ComponentProps, createContext, type ReactNode, useContext } from "react";
import { cn } from "#lib/utils";
import { Switch } from "#ui/switch";
import { Select, type SelectProps } from "./select";

/** The box around the lines of a settings screen. */
export const settingsPanel = "ring-in overflow-hidden rounded-card border border-border bg-surface";

export interface SettingsTitleProps {
  name: string;
  /** A line about the page. */
  note?: ReactNode;
  /** One action or switch, at the right. */
  children?: ReactNode;
}
export function SettingsTitle({ name, note, children }: SettingsTitleProps) {
  return (
    <header className="mb-4 flex min-h-8 items-start gap-4 max-md:flex-wrap">
      <div className="min-w-0 flex-1 max-md:basis-full">
        <h2 className="text-heading leading-8">{name}</h2>
        {note && <p className="max-w-[58ch] text-muted-foreground">{note}</p>}
      </div>
      {children}
    </header>
  );
}

export interface SettingsPartProps {
  name: string;
  /** A line about this part. */
  note?: ReactNode;
  /** A small mark or action at the right of the name. */
  end?: ReactNode;
  /** Usually one panel of lines. */
  children: ReactNode;
  className?: string;
}
export function SettingsPart({ name, note, end, children, className }: SettingsPartProps) {
  return (
    <section className={cn("mt-9", className)}>
      <div className="mb-2.5 flex items-end gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{name}</h3>
          {note && <p className="max-w-[64ch] text-muted-foreground">{note}</p>}
        </div>
        {end}
      </div>
      {children}
    </section>
  );
}

export interface SettingsLineProps {
  name: ReactNode;
  /** What it does, or when it doesn't. */
  note?: ReactNode;
  /** 15 to 18, before the name. */
  icon?: ReactNode;
  /** Puts a wide control below the words on a phone. */
  stack?: boolean;
  /** The control, named like the line with an aria-label. */
  children?: ReactNode;
}
/** One setting: what it is on the left, its control on the right. */
export function SettingsLine({ name, note, icon, stack, children }: SettingsLineProps) {
  return (
    <div
      className={cn(
        "flex min-h-14 items-center gap-x-6 gap-y-2 border-b border-border px-4 py-2.5 last:border-b-0",
        stack && "max-md:flex-wrap",
      )}
    >
      {icon && (
        <span className="-mr-2 grid size-7 shrink-0 place-items-center text-muted-foreground">{icon}</span>
      )}
      <div className={cn("min-w-0 flex-1", stack && "max-md:basis-3/4")}>
        <div className="font-medium">{name}</div>
        {note && <div className="text-meta text-muted-foreground">{note}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function SettingsChoice({ className = "w-44", ...rest }: SelectProps) {
  return <Select {...rest} className={className} />;
}

/** Whether the settings around can only be read. A disabled fieldset stops buttons and fields, but not switches, so they ask here. */
export const SettingsReadOnly = createContext(false);
export function SettingsSwitch(props: ComponentProps<typeof Switch>) {
  const readOnly = useContext(SettingsReadOnly);
  return <Switch {...props} disabled={readOnly || props.disabled} />;
}
