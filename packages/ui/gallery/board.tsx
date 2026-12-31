import { useState } from "react";
import { CanvasBoard, type CanvasBoardProps } from "../src";

/** A canvas in a frame, for the examples. It remembers what is changed in it. */
export function Board({ height, things, lines, ...rest }: CanvasBoardProps & { height: number }) {
  const [now, setNow] = useState({ things, lines: lines ?? [] });
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <div
      className="overflow-hidden border border-border"
      style={{ height, borderRadius: "var(--radius-card)" }}
    >
      <CanvasBoard
        picked={picked}
        onPick={setPicked}
        onChange={(id, change) =>
          setNow((was) => ({
            things: was.things.map((t) => (t.id === id ? { ...t, ...change } : t)),
            lines: was.lines.map((l) => (l.id === id ? { ...l, ...change } : l)),
          }))
        }
        {...rest}
        things={now.things}
        lines={now.lines}
      />
    </div>
  );
}
