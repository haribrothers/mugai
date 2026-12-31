import type { LucideIcon } from "lucide-react";
import type { Tint } from "#lib/types";
import { cn } from "#lib/utils";
import { iconGroups } from "../icons/icons.generated";

/* An icon is kept as text: an emoji as it is, a drawn icon as "i:<name>:<colour>". */
const drawn = new Map(iconGroups.flatMap(([, list]) => list.map((x) => [x[0], x] as const)));
export const drawnNames = [...drawn.keys()];

export const tintColor = (tint: string) => (tint === "ink" ? "currentColor" : `var(--cv-${tint}-line)`);
export const iconId = (name: string, tint: Tint = "ink") => `i:${name}:${tint}`;
export function readIcon(
  icon?: string,
): { Icon: LucideIcon; name: string; tint: string; words: string } | null {
  if (!icon?.startsWith("i:")) return null;
  const [, name = "", tint = "ink"] = icon.split(":");
  const hit = drawn.get(name);
  return hit ? { Icon: hit[1], name, tint, words: hit[2] } : null;
}

export interface GlyphProps {
  /** An emoji, or "i:<name>:<colour>". */
  icon: string;
  /** The square it stands in. An emoji fills 82% of it. Default: 16. */
  size?: number;
  className?: string;
}
/** An emoji or drawn icon, always inside a square of exactly `size`. */
export function Glyph({ icon, size = 16, className }: GlyphProps) {
  const own = readIcon(icon);
  const box = { width: size, height: size };
  if (own)
    return (
      <span
        className={cn("inline-grid shrink-0 place-items-center", className)}
        style={{ ...box, color: tintColor(own.tint) }}
      >
        <own.Icon size={size} strokeWidth={size > 30 ? 1.6 : 1.9} aria-hidden="true" />
      </span>
    );
  return (
    <span
      className={cn(
        "inline-grid shrink-0 place-items-center overflow-visible leading-none select-none",
        className,
      )}
      style={{ ...box, fontSize: size * 0.82 }}
      aria-hidden="true"
    >
      {icon}
    </span>
  );
}
