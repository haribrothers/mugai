import type { ReactNode } from "react";
import { cn } from "#lib/utils";

const notes = {
  green: "bg-accent-subtle text-accent-text",
  marigold: "bg-marigold-subtle text-marigold-text",
  red: "bg-danger-subtle text-danger-text",
  grey: "bg-muted text-foreground",
} as const;

export interface NoticeProps {
  /** Default: "marigold". */
  tone?: keyof typeof notes;
  /** 16, before the words. */
  icon?: ReactNode;
  /** At most two things to do about it. */
  actions?: ReactNode;
  /** Fills the width above a page, instead of standing between other things. */
  bar?: boolean;
  role?: "status" | "alert";
  children: ReactNode;
  className?: string;
}
/** Something to know, right where it matters: what is so, and at most two things to do about it. */
export function Notice({ tone = "marigold", icon, actions, bar, role, children, className }: NoticeProps) {
  const shape = bar
    ? "shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 px-5 py-2"
    : actions
      ? "flex-wrap items-center gap-x-4 gap-y-2 rounded-card px-4 py-3"
      : "items-start gap-2.5 rounded-card px-4 py-3";
  return (
    <div role={role} className={cn("flex", shape, notes[tone], className)}>
      {icon && <span className={cn("grid shrink-0", !bar && !actions && "mt-0.5")}>{icon}</span>}
      <p className={cn("min-w-0 flex-1", (bar || actions) && "basis-56")}>{children}</p>
      {actions}
    </div>
  );
}

const marks = {
  grey: "bg-muted text-muted-foreground",
  green: "bg-accent-subtle text-accent-text",
  marigold: "bg-marigold-subtle text-marigold-text",
  done: "bg-accent text-accent-foreground",
} as const;

export interface MessagePageProps {
  /** An icon of 24 to 26. */
  mark?: ReactNode;
  tone?: keyof typeof marks;
  title: ReactNode;
  words: ReactNode;
  /** In px. Default: 460. */
  width?: number;
  /** Nothing of the app stands around it. */
  whole?: boolean;
  role?: "status" | "alert";
  /** The ways on. */
  children?: ReactNode;
}
/** A whole page with one message: what is so, what it means for your things, and the way on. */
export function MessagePage({
  mark,
  tone = "grey",
  title,
  words,
  width = 460,
  whole,
  role,
  children,
}: MessagePageProps) {
  const As = whole ? "main" : "div";
  return (
    <As
      role={role === "alert" ? role : undefined}
      data-pane="sheet"
      className="grid h-full place-items-center overflow-y-auto px-6 py-10"
    >
      <div className="w-full" style={{ maxWidth: width }}>
        {mark && (
          <span
            className={cn("grid size-14 place-items-center rounded-overlay transition-colors", marks[tone])}
          >
            {mark}
          </span>
        )}
        <div role={role === "status" ? role : undefined}>
          <h1 className={cn("text-large text-balance", mark && "mt-5")}>{title}</h1>
          <p className="mt-2 text-body text-pretty text-muted-foreground">{words}</p>
        </div>
        {children}
      </div>
    </As>
  );
}
