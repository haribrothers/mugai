import type { ComponentProps, ReactNode } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";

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
    <div className="grid justify-items-center gap-1 px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      {children && <p className="max-w-[42ch] text-muted-foreground">{children}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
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

export interface PageTabProps extends ComponentProps<"button"> {
  /** Whether this is the view on show. One in a row is on. */
  on: boolean;
  /** 14px, before the words. */
  icon?: ReactNode;
}
/** The switch between ways of looking at the same things. */
export function PageTab({ on, icon, children, className, ...rest }: PageTabProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...rest}
      className={cn(
        "reach flex h-7 shrink-0 items-center gap-1.5 rounded-control px-2.5 text-meta whitespace-nowrap transition-colors duration-fast",
        on
          ? "bg-nav-active font-medium text-foreground"
          : "text-muted-foreground hover:bg-hover hover:text-foreground",
        className,
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/** Shown for the moment something heavy takes to load. */
export function Loading() {
  const words = useWords();
  return (
    <div className="grid h-full place-items-center" role="status" aria-label={words.loading}>
      <span className="size-6 animate-[mg-spin_800ms_linear_infinite] rounded-full border-2 border-input border-t-accent" />
    </div>
  );
}
