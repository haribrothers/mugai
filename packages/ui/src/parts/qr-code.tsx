import { useMemo } from "react";
import { useWords } from "#lib/words";

export interface QrCodeProps {
  /** The finished squares, row by row: true is dark. The room around them is drawn here. */
  squares: readonly (readonly boolean[])[];
  /** In px, never smaller than 128. Default: 208. */
  size?: number;
  /** What it is for, for a screen reader. */
  label?: string;
}
/** A square code for the camera of another device. It is always dark on light, also in the dark, because many cameras can't read it the other way round. */
export function QrCode({ squares, size = 208, label }: QrCodeProps) {
  const words = useWords();
  const path = useMemo(
    () => squares.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join(""),
    [squares],
  );
  const count = squares.length;
  return (
    <span className="inline-block rounded-card border border-border bg-surface p-4 text-foreground dark:bg-foreground dark:text-background">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${count} ${count}`}
        role="img"
        aria-label={label ?? words.qr}
        shapeRendering="crispEdges"
        className="block"
      >
        <path d={path} fill="currentColor" />
      </svg>
    </span>
  );
}
