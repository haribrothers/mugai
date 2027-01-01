import type { ComponentProps, ReactNode } from "react";
import { cn } from "#lib/utils";
import { Button } from "#ui/button";
import { Tooltip } from "#ui/tooltip";

export interface IconButtonProps extends Omit<ComponentProps<"button">, "children"> {
  /** What it does. It is the name for a screen reader and the tooltip. */
  label: string;
  /** Its keys, shown in the tooltip. */
  shortcut?: string;
  /** For a tool that is on or off. */
  active?: boolean;
  /** Where the tooltip stands. Default: "bottom". */
  side?: "top" | "right" | "bottom" | "left";
  children: ReactNode;
}
export function IconButton({
  label,
  shortcut,
  active,
  className,
  children,
  side = "bottom",
  ...rest
}: IconButtonProps) {
  return (
    <Tooltip content={label} shortcut={shortcut} side={side}>
      <Button
        variant="ghost"
        size="tool"
        aria-label={label}
        aria-pressed={active}
        {...rest}
        className={cn(
          "text-muted-foreground hover:text-foreground",
          active && "bg-nav-active text-foreground",
          className,
        )}
      >
        {children}
      </Button>
    </Tooltip>
  );
}

export interface SmallButtonProps extends Omit<ComponentProps<"button">, "children"> {
  label: string;
  children: ReactNode;
}
/** A small button with only an icon, inside a field or a line of settings. */
export function SmallButton({ label, children, className, ...rest }: SmallButtonProps) {
  return (
    <Button
      variant="ghost"
      size="tool"
      aria-label={label}
      title={label}
      {...rest}
      className={cn("text-muted-foreground hover:text-foreground", className)}
    >
      {children}
    </Button>
  );
}

/** A small quiet button with words, and an icon where it helps: the choices beside a title, or "Add a line". */
export function WordsButton({ children, className, ...rest }: ComponentProps<"button">) {
  return (
    <Button
      variant="ghost"
      size="words"
      {...rest}
      className={cn("text-muted-foreground hover:text-foreground", className)}
    >
      {children}
    </Button>
  );
}

/** For buttons that show when the pointer is on their row or card. They keep their place, so a menu opened from one stays beside it. */
export const reveal = (group: "row" | "card") =>
  cn(
    "opacity-0 transition-opacity duration-fast focus-within:opacity-100 has-[[data-popup-open]]:opacity-100 pointer-coarse:opacity-100",
    group === "row" ? "group-hover/row:opacity-100" : "group-hover/card:opacity-100",
  );
