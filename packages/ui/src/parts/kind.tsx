import {
  FileText,
  GalleryVerticalEnd,
  KeyRound,
  type LucideIcon,
  Mic,
  NotebookPen,
  Paperclip,
  Shapes,
  SquareCheckBig,
  SquareTerminal,
  Table2,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { KindName } from "#lib/types";
import { cn, tileRadius } from "#lib/utils";

export const kindIcons: Record<KindName, LucideIcon> = {
  page: FileText,
  canvas: Shapes,
  table: Table2,
  pad: NotebookPen,
  issue: SquareCheckBig,
  runbook: SquareTerminal,
  secret: KeyRound,
  voice: Mic,
  file: Paperclip,
  cards: GalleryVerticalEnd,
};

export interface KindMarkProps {
  type: KindName;
  /** The tile, in px. Default: 24. */
  size?: number;
  className?: string;
}
/** A coloured square that says what kind of thing something is. */
export function KindMark({ type, size = 24, className }: KindMarkProps) {
  const Icon = kindIcons[type];
  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center", className)}
      style={{
        width: size,
        height: size,
        borderRadius: tileRadius(size),
        background: `var(--obj-${type})`,
        color: `var(--obj-${type}-ink)`,
      }}
    >
      <Icon size={Math.round(size * 0.58)} strokeWidth={2} aria-hidden="true" />
    </span>
  );
}

export interface KindIconProps {
  type: KindName;
  /** In px. Studio draws a tile 4px larger. Default: 16. */
  size?: number;
}
/** The same for menus and lists. The style sheet draws it the way of the style in use. */
export function KindIcon({ type, size = 16 }: KindIconProps) {
  const Icon = kindIcons[type];
  const values = {
    "--size": `${size}px`,
    "--ink": `var(--obj-${type}-ink)`,
    "--ground": `var(--obj-${type})`,
  };
  return (
    <span className="kind-icon" style={values as CSSProperties}>
      <Icon strokeWidth={1.8} aria-hidden="true" />
    </span>
  );
}
