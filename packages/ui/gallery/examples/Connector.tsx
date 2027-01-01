import { useState } from "react";
import { CanvasBoard, type CanvasLine, type CanvasThing, LineBar, stepTextSize } from "../../src";

export const about = { group: "Canvas", order: 3, height: 640, width: 960 } as const;

const box = (id: string, x: number, y: number, text: string): CanvasThing => ({
  id,
  type: "shape",
  shape: "round",
  fill: "paper",
  x,
  y,
  w: 128,
  h: 52,
  text,
});
const word = (id: string, x: number, text: string): CanvasThing => ({
  id,
  type: "text",
  x,
  y: 470,
  text,
  size: 13,
});
const things = [
  box("customer", 0, 0, "Customer"),
  box("page", 300, 36, "Order page"),
  box("page2", 0, 180, "Order page"),
  box("pay", 300, 216, "Payments"),
  box("pay2", 0, 360, "Payments"),
  box("screen", 300, 396, "Kitchen screen"),
  box("kitchen", 560, 0, "Kitchen"),
  box("rider", 860, 36, "Rider"),
  box("queue", 560, 180, "Queue"),
  box("screen2", 860, 216, "Kitchen screen"),
  box("orders", 560, 360, "Orders"),
  box("reports", 860, 396, "Reports"),
  word("left", 0, "Curved, right angles and straight"),
  word("right", 560, "Dashed with a dot, traffic flowing, thick with no arrow"),
];
const start: CanvasLine[] = [
  { id: "opens", from: "customer", to: "page", text: "opens" },
  { id: "pays", from: "page2", to: "pay", text: "pays", route: "elbow" },
  { id: "straight", from: "pay2", to: "screen", route: "straight" },
  { id: "ready", from: "kitchen", to: "rider", text: "ready", dash: true, start: "dot", ink: "marigold" },
  { id: "flow", from: "queue", to: "screen2", flow: true, ink: "blue" },
  { id: "nightly", from: "orders", to: "reports", text: "nightly", weight: 4, end: "none", ink: "grey" },
];
function Example() {
  const [lines, setLines] = useState(start);
  const [picked, setPicked] = useState(["pays"]);
  const change = (ids: string[], more: (line: CanvasLine) => Partial<CanvasLine>) =>
    setLines((was) => was.map((l) => (ids.includes(l.id) ? { ...l, ...more(l) } : l)));
  return (
    <div
      className="overflow-hidden border border-border"
      style={{ height: 600, borderRadius: "var(--radius-card)" }}
    >
      <CanvasBoard
        label="How an order travels"
        things={things}
        lines={lines}
        picked={picked}
        onPick={setPicked}
        onChange={(id, more) => change([id], () => more)}
        lineBar={
          <LineBar
            lines={lines.filter((l) => picked.includes(l.id))}
            onChange={(more) => change(picked, () => more)}
            onResize={(how) =>
              change(picked, (l) => ({
                size:
                  "by" in how ? stepTextSize(l.size ?? 12.5, how.by) : how.to === "auto" ? undefined : how.to,
              }))
            }
            onLabel={() => change(picked, (l) => ({ text: l.text || "label" }))}
            onRemove={() => setLines((was) => was.filter((l) => !picked.includes(l.id)))}
          />
        }
      />
    </div>
  );
}
export default Example;
