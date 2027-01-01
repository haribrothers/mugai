import type { ComponentProps, ReactNode } from "react";
import { cn } from "#lib/utils";
import { EmptyState as KolamEmptyState } from "#ui/empty-state";
import { Spinner } from "#ui/spinner";
import { Toggle } from "#ui/toggle";

export interface EmptyStateProps {
  /** What is not there, in one line. */
  title: string;
  /** One or two sentences about the next step. */
  children?: ReactNode;
  /** One Button. */
  action?: ReactNode;
}
export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <KolamEmptyState
      title={title}
      description={children}
      action={action}
      className="max-w-none px-6 py-14 [&>[data-slot=empty-state-icon]]:hidden"
    />
  );
}

export interface HeadProps {
  title: ReactNode;
  /** A line under it, such as how many there are. */
  note?: ReactNode;
  /** Actions, at the right. */
  children?: ReactNode;
  className?: string;
}
/** The top of every list screen: the same size, height and edges everywhere. */
export function Head({ title, note, children, className }: HeadProps) {
  return (
    <header className={cn("flex min-h-8 flex-wrap items-center gap-x-2 gap-y-2", className)}>
      <div className="min-w-0 flex-1">
        <h1 className="text-title">{title}</h1>
        {note && <div className="mt-0.5 flex items-center gap-1.5 text-muted-foreground">{note}</div>}
      </div>
      {children}
    </header>
  );
}

export interface PageTabProps extends Omit<ComponentProps<"button">, "value" | "onChange"> {
  /** Whether this is the view on show. One in a row is on. */
  on: boolean;
  /** 14px, before the words. */
  icon?: ReactNode;
}
/** The switch between ways of looking at the same things. */
export function PageTab({ on, icon, children, className, ...rest }: PageTabProps) {
  return (
    <Toggle
      size="tool"
      pressed={on}
      {...rest}
      className={cn(
        on ? "font-medium" : "font-normal text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      {icon}
      {children}
    </Toggle>
  );
}

/** Shown for the moment something heavy takes to load. */
export function Loading() {
  return (
    <div className="grid h-full place-items-center">
      <Spinner size="lg" className="text-accent-text" />
    </div>
  );
}
