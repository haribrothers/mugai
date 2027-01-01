import { parts } from "@mugai/copy";
import { type CanvasThing, canvasColors, shapeGroups } from "../../src";
import { Board } from "../board";

export const about = { group: "Canvas", order: 2, height: 800, width: 960 } as const;

const { shapes, shapeGroups: names } = parts.canvas;
const things: CanvasThing[] = [];
let y = 0;
for (const { id, kinds } of shapeGroups) {
  things.push({ id, type: "text", x: 0, y: y + 24, text: names[id], size: 13 });
  kinds.forEach((shape, i) => {
    const x = 110 + (i % 7) * 142;
    const top = y + Math.floor(i / 7) * 98;
    const brace = shape === "braceLeft" || shape === "braceRight";
    things.push({
      id: shape,
      type: "shape",
      shape,
      fill: "paper",
      size: 11,
      x: shape === "braceLeft" ? x + 88 : x,
      y: top,
      w: brace ? 36 : 124,
      h: shape === "actor" ? 54 : 78,
      text: brace ? "" : shape === "triangleDown" ? "Pointing down" : shapes[shape],
    });
    if (brace)
      things.push({
        id: `${shape}-name`,
        type: "text",
        x: x + (shape === "braceLeft" ? 6 : 42),
        y: top + 30,
        text: shapes[shape],
        size: 11,
      });
  });
  y += Math.ceil(kinds.length / 7) * 98;
}
things.push(
  { id: "fills", type: "text", x: 0, y: y + 34, text: "Fills", size: 13 },
  { id: "sketch", type: "text", x: 0, y: y + 96, text: "Sketch", size: 13 },
  ...canvasColors.flatMap((fill, i) =>
    (["clean", "sketch"] as const).map(
      (look): CanvasThing => ({
        id: `${fill}-${look}`,
        type: "shape",
        shape: "round",
        fill,
        look,
        size: 12,
        text: fill,
        x: 110 + i * 90,
        y: y + (look === "clean" ? 24 : 86),
        w: 80,
        h: 46,
      }),
    ),
  ),
);
const Example = () => <Board label="Every shape" height={760} things={things} />;
export default Example;
