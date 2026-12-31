import type { CanvasLine, CanvasThing } from "../src";
import { states } from "./data";

const frame = (
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  fill: "paper" | "green" | "blue",
) => ({ id, type: "frame", x, y, w, h, title, fill }) as const;
const note = (id: string, x: number, y: number, text: string, color: "pink" | "yellow" | "blue" | "orange") =>
  ({ id, type: "sticky", x, y, text, color }) as const;
const mind = (id: string, x: number, y: number, text: string, root = false) =>
  ({ id, type: "mind", x, y, text, root, tint: root ? "marigold" : "none" }) as const;
const todo = states[2];
const live = (id: string, x: number, y: number, title: string, hint: string): CanvasThing => ({
  id,
  type: "item",
  x,
  y,
  item: { type: "issue", title, hint, state: todo },
  assignee: "Asha Kumar",
});

/** A made-up canvas from a workshop, for the small pictures of it. */
export const workshop: CanvasThing[] = [
  frame("f1", 0, 0, 780, 430, "What could break on festival day?", "paper"),
  frame("f2", 840, 0, 640, 430, "What we will do about it", "green"),
  frame("f3", 0, 490, 780, 360, "Where the time goes", "blue"),
  { id: "title", type: "text", x: 0, y: -126, text: "Festival day pre-mortem", size: 40, bold: true },
  note("n1", 30, 70, "Payment provider slows down at 7 pm", "pink"),
  note("n2", 210, 60, "Printers run out of paper", "yellow"),
  note("n3", 390, 74, "Menu shows sold-out dishes", "pink"),
  note("n4", 570, 62, "Riders can't find the lane", "blue"),
  note("n5", 40, 250, "Queue backs up and nobody notices", "pink"),
  note("n6", 220, 246, "Kitchen can't read English tickets", "yellow"),
  note("n7", 400, 256, "Discount code shared on a forum", "orange"),
  {
    id: "board",
    type: "kanban",
    x: 864,
    y: 56,
    title: "Actions",
    columns: [
      {
        id: "todo",
        name: "To do",
        cards: [
          { id: "c1", text: "Second payment route" },
          { id: "c2", text: "Spare paper rolls" },
        ],
      },
      { id: "doing", name: "Doing", cards: [{ id: "c3", text: "Queue alarm at 200" }] },
    ],
  },
  live("i1", 864, 290, "Load test for festival traffic", "FES-50"),
  live("i2", 1140, 290, "Write the runbook for a stuck orders queue", "ORD-45"),
  { id: "s1", type: "stamp", x: 330, y: 180, emoji: "🔥" },
  { id: "s2", type: "stamp", x: 180, y: 370, emoji: "👀" },
  mind("m0", 40, 650, "7 pm rush", true),
  mind("m1", 270, 560, "Checkout"),
  mind("m2", 270, 650, "Kitchen"),
  mind("m3", 270, 740, "Delivery"),
  mind("m4", 470, 530, "UPI retries"),
  mind("m5", 470, 590, "Address typing"),
  mind("m6", 470, 650, "Ticket queue"),
];
export const workshopLines: CanvasLine[] = (
  [
    ["m0", "m1"],
    ["m0", "m2"],
    ["m0", "m3"],
    ["m1", "m4"],
    ["m1", "m5"],
    ["m2", "m6"],
  ] as const
).map(([from, to]) => ({ id: `${from}-${to}`, from, to, end: "none" }));
