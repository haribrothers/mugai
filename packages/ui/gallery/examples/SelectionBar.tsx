import { useState } from "react";
import {
  CanvasBoard,
  type CanvasLine,
  type CanvasThing,
  type PickedThing,
  type SelectionActs,
  SelectionBar,
} from "../../src";

export const about = { group: "Canvas", order: 5, height: 990, width: 960 } as const;

const nothing = () => {};
/** The part only says what was asked for. This example does what is easy to do, so that it can be tried. */
function Picked({
  label,
  height,
  start,
  lines,
}: {
  label: string;
  height: number;
  start: CanvasThing[];
  lines?: CanvasLine[];
}) {
  const [things, setThings] = useState(start);
  const [picked, setPicked] = useState(start.map((t) => t.id));
  const patch = (change: (t: CanvasThing) => object) =>
    setThings((was) => was.map((t) => (picked.includes(t.id) ? ({ ...t, ...change(t) } as CanvasThing) : t)));
  const chosen = things.filter((t) => picked.includes(t.id)) as PickedThing[];
  const acts: SelectionActs = {
    patchAll: (data) => patch(() => data),
    resize: (how) =>
      patch((t) => ({
        size:
          "to" in how ? (how.to === "auto" ? undefined : how.to) : ((t as PickedThing).size ?? 15) + how.by,
      })),
    measure: (size) => patch(() => size),
    look: (look) => patch(() => ({ look })),
    format: (kind) => patch((t) => ({ [kind]: !(t as PickedThing)[kind] })),
    order: nothing,
    align: nothing,
    labels: nothing,
    grid: nothing,
    layered: nothing,
    group: nothing,
    ungroup: nothing,
    lock: nothing,
    duplicate: nothing,
    copy: nothing,
    frame: nothing,
    issues: nothing,
    link: nothing,
    present: nothing,
    remove: () => setThings((was) => was.filter((t) => !picked.includes(t.id))),
  };
  return (
    <div
      className="overflow-hidden border border-border"
      style={{ height, borderRadius: "var(--radius-card)" }}
    >
      <CanvasBoard
        label={label}
        things={things}
        lines={lines}
        picked={picked}
        onPick={setPicked}
        onChange={(id, change) => setThings((was) => was.map((t) => (t.id === id ? { ...t, ...change } : t)))}
        bar={<SelectionBar picked={chosen} acts={acts} />}
      />
    </div>
  );
}
const Example = () => (
  <div style={{ display: "grid", gap: 16 }}>
    <Picked
      label="A note is picked"
      height={330}
      start={[
        {
          id: "note",
          type: "sticky",
          x: 0,
          y: 0,
          w: 110,
          h: 110,
          text: "Riders call twice",
          color: "yellow",
        },
      ]}
    />
    <Picked
      label="Text is picked"
      height={270}
      start={[{ id: "text", type: "text", x: 0, y: 0, text: "Orders, from tap to table", size: 28 }]}
    />
    <Picked
      label="Three shapes are picked"
      height={320}
      start={[
        { id: "screen", type: "shape", shape: "round", x: 0, y: 0, text: "Kitchen screen", fill: "marigold" },
        {
          id: "orders",
          type: "shape",
          shape: "cylinder",
          x: 260,
          y: 0,
          w: 160,
          h: 92,
          text: "Orders",
          fill: "blue",
        },
        { id: "reports", type: "shape", shape: "round", x: 520, y: 0, text: "Reports", fill: "paper" },
      ]}
      lines={[
        { id: "a", from: "screen", to: "orders" },
        { id: "b", from: "orders", to: "reports" },
      ]}
    />
  </div>
);
export default Example;
