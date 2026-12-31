import type { ComponentProps, ReactNode } from "react";
import { cn } from "#lib/utils";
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
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        {...rest}
        className={cn(
          "reach grid size-7 shrink-0 place-items-center rounded-control text-muted-foreground transition-colors duration-fast hover:bg-hover hover:text-foreground disabled:opacity-40",
          active && "bg-nav-active text-foreground",
          className,
        )}
      >
        {children}
      </button>
    </Tooltip>
  );
}

/** For buttons that show when the pointer is on their row or card. They keep their place, so a menu opened from one stays beside it. */
export const reveal = (group: "row" | "card") =>
  cn(
    "opacity-0 transition-opacity duration-fast focus-within:opacity-100 has-[[data-popup-open]]:opacity-100 pointer-coarse:opacity-100",
    group === "row" ? "group-hover/row:opacity-100" : "group-hover/card:opacity-100",
  );
