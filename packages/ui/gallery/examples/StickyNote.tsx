import type { CanvasThing, StickyColor } from "../../src";
import { Board } from "../board";

export const about = { group: "Canvas", order: 1, height: 460, width: 960 } as const;

const notes: [string, string, StickyColor, string[]?][] = [
  ["Kitchen gets the order late on Fridays", "Meera", "yellow"],
  ["Show the wait on the order page", "Asha", "orange", ["idea"]],
  ["Riders call twice", "Meera", "green"],
  ["Group orders for one office", "Ravi", "blue"],
  ["Diwali menu by October", "Asha", "pink"],
  ["What if the payment fails after the kitchen starts?", "Ravi", "violet"],
  ["Park this", "Meera", "grey"],
];
const things: CanvasThing[] = [
  ...notes.map(
    ([text, by, color, tags], i): CanvasThing => ({
      id: `n${i}`,
      type: "sticky",
      x: i * 176,
      y: 0,
      text,
      by,
      color,
      tags,
    }),
  ),
  { id: "empty", type: "sticky", x: 0, y: 190, text: "", color: "yellow" },
  { id: "drawn", type: "sticky", x: 176, y: 190, text: "Drawn by hand", color: "blue", look: "sketch" },
  {
    id: "set",
    type: "sticky",
    x: 352,
    y: 190,
    text: "A set size stays, whatever the words",
    color: "green",
    size: 14,
  },
  {
    id: "bold",
    type: "sticky",
    x: 528,
    y: 190,
    text: "Bold for the one thing that matters",
    color: "pink",
    bold: true,
  },
];
const Example = () => <Board label="Notes about ordering" height={420} things={things} />;
export default Example;
