import { Glyph } from "./glyph";

export interface FolderMarkProps {
  /** green, marigold, blue, pink, violet or grey. Default: "green". */
  color?: string;
  /** In px. Default: 16. */
  size?: number;
  /** Draws it with its front leaning forward. */
  open?: boolean;
  /** The folder's own icon. It takes the place of the folder. */
  icon?: string;
}
export function FolderMark({ color = "green", size = 16, open = false, icon }: FolderMarkProps) {
  if (icon) return <Glyph icon={icon} size={size} />;
  const fill = `var(--fold-${color}, var(--fold-green))`;
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" className="shrink-0" aria-hidden="true">
      <path
        d="M2 5.5A1.5 1.5 0 0 1 3.5 4h4l1.8 2h7.2A1.5 1.5 0 0 1 18 7.5v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 14.5Z"
        fill={fill}
        opacity={0.55}
      />
      <path
        d={
          open
            ? "M4.3 9h14.4l-1.9 6.1a1.3 1.3 0 0 1-1.25.9H2.5Z"
            : "M2 8.2h16v6.3a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 14.5Z"
        }
        fill={fill}
      />
    </svg>
  );
}
