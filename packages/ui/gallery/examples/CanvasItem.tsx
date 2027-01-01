import type { CanvasLine, CanvasThing } from "../../src";
import { Board } from "../board";
import { states } from "../data";

export const about = { group: "Canvas", order: 7, height: 780, width: 960 } as const;

const review = states.find((s) => s.id === "review");
const things: CanvasThing[] = [
  {
    id: "frame",
    type: "frame",
    x: 0,
    y: 0,
    w: 640,
    h: 200,
    title: "Frame: Ordering in the cloud",
    fill: "blue",
  },
  { id: "api", type: "icon", x: 40, y: 44, icon: "i:globe:violet", label: "Orders API" },
  { id: "place", type: "icon", x: 200, y: 44, icon: "i:zap:marigold", label: "Place order" },
  { id: "store", type: "icon", x: 360, y: 44, icon: "i:database:pink", label: "Orders", bare: true },
  { id: "riders", type: "icon", x: 500, y: 44, icon: "i:truck:marigold", label: "Riders" },
  { id: "launch", type: "mind", x: 40, y: 330, text: "Launch week", root: true, tint: "green" },
  { id: "menu", type: "mind", x: 240, y: 270, text: "Menu", tint: "marigold" },
  { id: "ride", type: "mind", x: 240, y: 330, text: "Riders", tint: "blue" },
  { id: "offers", type: "mind", x: 240, y: 390, text: "Offers", tint: "pink" },
  { id: "text", type: "text", x: 0, y: 520, text: "Text, anywhere", size: 28 },
  { id: "stamp", type: "stamp", x: 230, y: 512, emoji: "🎉" },
  {
    id: "issue",
    type: "item",
    x: 700,
    y: 0,
    item: { type: "issue", title: "Retry failed UPI payments", hint: "ORD-38", state: review, part: 0.7 },
    assignee: "Ravi Menon",
  },
  {
    id: "page",
    type: "item",
    x: 700,
    y: 90,
    item: { type: "page", title: "Payment retries" },
    picture: (
      <div className="px-4 pt-3 text-tiny">
        <p className="text-muted-foreground">
          UPI payments fail about 3% of the time, and two thirds of those succeed on a second try.
        </p>
        <p className="mt-1 font-semibold">Rules</p>
        <p className="text-muted-foreground">Retry after 2, 8 and 30 seconds.</p>
      </div>
    ),
  },
  {
    id: "board",
    type: "kanban",
    x: 400,
    y: 270,
    title: "Kanban board",
    columns: [
      {
        id: "todo",
        name: "To do",
        cards: [
          { id: "a", text: "New menu photos" },
          { id: "b", text: "Rider app copy" },
        ],
      },
      { id: "doing", name: "Doing", cards: [{ id: "c", text: "Payment retries" }] },
    ],
  },
  {
    id: "grid",
    type: "grid",
    x: 400,
    y: 520,
    cells: [
      ["Dish", "Price"],
      ["Masala dosa", "₹90"],
      ["Filter coffee", "₹40"],
    ],
  },
  {
    id: "code",
    type: "code",
    x: 700,
    y: 540,
    lang: "typescript",
    text: 'const paid = await pay(order);\nif (!paid) hold(order, "2m");',
  },
  { id: "picture", type: "image", x: 0, y: 590, w: 200, h: 110, src: "", alt: "The kitchen" },
];
const lines: CanvasLine[] = [
  { id: "l1", from: "api", to: "place" },
  { id: "l2", from: "place", to: "store" },
  ...["menu", "ride", "offers"].map(
    (to): CanvasLine => ({ id: to + 1, from: "launch", to, sides: ["r", "l"], end: "none" }),
  ),
];
const Example = () => (
  <Board
    label="Everything that can stand on a canvas"
    height={740}
    things={things}
    lines={lines}
    onOpen={() => {}}
  />
);
export default Example;
