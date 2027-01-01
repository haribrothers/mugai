/** The paints of a canvas. Each brings a fill, an ink for words on it and a line. */
export type CanvasColor =
  "none" | "paper" | "green" | "marigold" | "blue" | "pink" | "violet" | "teal" | "red" | "grey" | "ink";
export const canvasColors: CanvasColor[] = [
  "paper",
  "green",
  "marigold",
  "blue",
  "pink",
  "violet",
  "teal",
  "red",
  "grey",
  "ink",
  "none",
];
export type StickyColor = "yellow" | "orange" | "green" | "blue" | "pink" | "violet" | "grey";
export const stickyColors: StickyColor[] = ["yellow", "orange", "green", "blue", "pink", "violet", "grey"];
/** How one thing is drawn: with a ruler, or by hand. */
export type CanvasLook = "clean" | "sketch";

export type CanvasShapeKind =
  | "rect"
  | "round"
  | "pill"
  | "ellipse"
  | "triangle"
  | "triangleDown"
  | "pentagon"
  | "octagon"
  | "star"
  | "heart"
  | "plus"
  | "speech"
  | "diamond"
  | "parallelogram"
  | "trapezoid"
  | "hexagon"
  | "document"
  | "documents"
  | "subprocess"
  | "storage"
  | "manualInput"
  | "delay"
  | "display"
  | "note"
  | "cylinder"
  | "queue"
  | "cloud"
  | "server"
  | "actor"
  | "braceLeft"
  | "braceRight"
  | "arrowRight"
  | "arrowLeft"
  | "arrowBoth"
  | "chevron";
export type ShapeGroup = "basic" | "flowchart" | "system" | "arrows";
export const shapeGroups: { id: ShapeGroup; kinds: CanvasShapeKind[] }[] = [
  {
    id: "basic",
    kinds: [
      "rect",
      "round",
      "pill",
      "ellipse",
      "triangle",
      "triangleDown",
      "pentagon",
      "octagon",
      "star",
      "heart",
      "plus",
      "speech",
    ],
  },
  {
    id: "flowchart",
    kinds: [
      "diamond",
      "parallelogram",
      "trapezoid",
      "hexagon",
      "document",
      "documents",
      "subprocess",
      "storage",
      "manualInput",
      "delay",
      "display",
      "note",
    ],
  },
  { id: "system", kinds: ["cylinder", "queue", "cloud", "server", "actor", "braceLeft", "braceRight"] },
  { id: "arrows", kinds: ["arrowRight", "arrowLeft", "arrowBoth", "chevron"] },
];

/** Words that share a look, where they differ from the thing they are in. */
export interface TextRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  size?: number;
  ink?: CanvasColor;
  face?: "hand" | "plain";
}
/** The look of all the words in a thing. */
export interface TextStyles {
  /** In px. */
  size?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  /** Another colour for the words. */
  ink?: CanvasColor;
  align?: "left" | "center" | "right";
  /** Line by line, the parts with a look of their own. Read only while they spell the same text. */
  runs?: TextRun[][];
}
export type WordFormat = "bold" | "italic" | "underline" | "strike";

const steps = [
  8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 96, 120, 144, 192,
];
export const textSizes = [10, 12, 14, 16, 20, 24, 28, 36, 48, 64];
export const clampTextSize = (n: number) => Math.min(400, Math.max(6, Math.round(n)));
/** The next text size up or down. */
export function stepTextSize(n: number, by: 1 | -1) {
  const now = Math.round(n);
  return by > 0
    ? (steps.find((s) => s > now) ?? clampTextSize(now * 1.25))
    : (steps.findLast((s) => s < now) ?? now);
}
const fits = [30, 26, 22, 19, 17, 15, 13, 12, 11, 10];
/** The largest size at which the words fit their paper. */
export function fitText(text: string, w: number, h: number) {
  const longest = Math.max(0, ...text.split(/\s+/).map((word) => word.length));
  for (const size of fits) {
    const perLine = Math.max(3, Math.floor(w / (size * 0.54)));
    const lines = text.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / perLine)), 0);
    if (lines * size * 1.28 <= h && longest <= perLine) return size;
  }
  return 10;
}
/** What several things have in common, or null when they differ. */
export const shared = <T>(list: T[]): T | null =>
  list.length && list.every((x) => x === list[0]) ? (list[0] ?? null) : null;

const r1 = (n: number) => Math.round(n * 10) / 10;
const poly = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L")}Z`;
const ring = (n: number, w: number, h: number, turn = -Math.PI / 2, inner?: number): [number, number][] =>
  Array.from({ length: inner ? n * 2 : n }, (_, i) => {
    const a = turn + (i * Math.PI * 2) / (inner ? n * 2 : n),
      k = inner && i % 2 ? inner : 1;
    return [w / 2 + (Math.cos(a) * w * k) / 2, h / 2 + (Math.sin(a) * h * k) / 2];
  });

/** A shape's outline, and any lines drawn inside it. */
export function shapeOutline(
  kind: CanvasShapeKind,
  w: number,
  h: number,
): { d: string; inner?: string; open?: boolean } {
  const rr = (r: number) => {
    const q = Math.min(r, w / 2, h / 2);
    return `M${q} 0H${w - q}A${q} ${q} 0 0 1 ${w} ${q}V${h - q}A${q} ${q} 0 0 1 ${w - q} ${h}H${q}A${q} ${q} 0 0 1 0 ${h - q}V${q}A${q} ${q} 0 0 1 ${q} 0Z`;
  };
  const k = Math.min(w * 0.2, h * 0.5, 40);
  switch (kind) {
    case "rect":
      return { d: rr(2) };
    case "round":
      return { d: rr(12) };
    case "pill":
      return { d: rr(999) };
    case "ellipse":
      return { d: `M0 ${h / 2}A${w / 2} ${h / 2} 0 1 1 ${w} ${h / 2}A${w / 2} ${h / 2} 0 1 1 0 ${h / 2}Z` };
    case "diamond":
      return {
        d: poly([
          [w / 2, 0],
          [w, h / 2],
          [w / 2, h],
          [0, h / 2],
        ]),
      };
    case "triangle":
      return {
        d: poly([
          [w / 2, 0],
          [w, h],
          [0, h],
        ]),
      };
    case "triangleDown":
      return {
        d: poly([
          [0, 0],
          [w, 0],
          [w / 2, h],
        ]),
      };
    case "parallelogram":
      return {
        d: poly([
          [k, 0],
          [w, 0],
          [w - k, h],
          [0, h],
        ]),
      };
    case "trapezoid":
      return {
        d: poly([
          [k, 0],
          [w - k, 0],
          [w, h],
          [0, h],
        ]),
      };
    case "pentagon":
      return { d: poly(ring(5, w, h)) };
    case "hexagon":
      return {
        d: poly([
          [k, 0],
          [w - k, 0],
          [w, h / 2],
          [w - k, h],
          [k, h],
          [0, h / 2],
        ]),
      };
    case "octagon":
      return {
        d: poly(
          ring(8, w * 1.08, h * 1.08, Math.PI / 8).map(([x, y]) => [
            Math.min(w, Math.max(0, x - w * 0.04)),
            Math.min(h, Math.max(0, y - h * 0.04)),
          ]),
        ),
      };
    case "star":
      return { d: poly(ring(5, w, h, -Math.PI / 2, 0.45)) };
    case "heart":
      return {
        d: `M${w / 2} ${h}C${-w * 0.25} ${h * 0.5} ${w * 0.1} ${-h * 0.2} ${w / 2} ${h * 0.24}C${w * 0.9} ${-h * 0.2} ${w * 1.25} ${h * 0.5} ${w / 2} ${h}Z`,
      };
    case "plus": {
      const a = w / 3,
        q = h / 3;
      return {
        d: poly([
          [a, 0],
          [w - a, 0],
          [w - a, q],
          [w, q],
          [w, h - q],
          [w - a, h - q],
          [w - a, h],
          [a, h],
          [a, h - q],
          [0, h - q],
          [0, q],
          [a, q],
        ]),
      };
    }
    case "arrowRight":
      return {
        d: poly([
          [0, h * 0.25],
          [w - k * 1.4, h * 0.25],
          [w - k * 1.4, 0],
          [w, h / 2],
          [w - k * 1.4, h],
          [w - k * 1.4, h * 0.75],
          [0, h * 0.75],
        ]),
      };
    case "arrowLeft":
      return {
        d: poly([
          [w, h * 0.25],
          [k * 1.4, h * 0.25],
          [k * 1.4, 0],
          [0, h / 2],
          [k * 1.4, h],
          [k * 1.4, h * 0.75],
          [w, h * 0.75],
        ]),
      };
    case "arrowBoth":
      return {
        d: poly([
          [0, h / 2],
          [k * 1.4, 0],
          [k * 1.4, h * 0.25],
          [w - k * 1.4, h * 0.25],
          [w - k * 1.4, 0],
          [w, h / 2],
          [w - k * 1.4, h],
          [w - k * 1.4, h * 0.75],
          [k * 1.4, h * 0.75],
          [k * 1.4, h],
        ]),
      };
    case "chevron":
      return {
        d: poly([
          [0, 0],
          [w - k, 0],
          [w, h / 2],
          [w - k, h],
          [0, h],
          [k, h / 2],
        ]),
      };
    case "cylinder": {
      const e = Math.min(h * 0.14, 16);
      return {
        d: `M0 ${e}A${w / 2} ${e} 0 0 1 ${w} ${e}V${h - e}A${w / 2} ${e} 0 0 1 0 ${h - e}Z`,
        inner: `M0 ${e}A${w / 2} ${e} 0 0 0 ${w} ${e}`,
      };
    }
    case "queue": {
      const e = Math.min(w * 0.1, 14);
      return {
        d: `M${e} 0H${w - e}A${e} ${h / 2} 0 0 1 ${w - e} ${h}H${e}A${e} ${h / 2} 0 0 1 ${e} 0Z`,
        inner: `M${w - e} 0A${e} ${h / 2} 0 0 0 ${w - e} ${h}`,
      };
    }
    case "cloud":
      return {
        d: `M${w * 0.24} ${h * 0.92}C${w * 0.02} ${h * 0.94} ${-w * 0.04} ${h * 0.56} ${w * 0.14} ${h * 0.5}C${w * 0.08} ${h * 0.2} ${w * 0.34} ${h * 0.08} ${w * 0.44} ${h * 0.22}C${w * 0.54} ${-h * 0.06} ${w * 0.84} ${h * 0.04} ${w * 0.82} ${h * 0.36}C${w * 1.04} ${h * 0.4} ${w * 1.04} ${h * 0.9} ${w * 0.78} ${h * 0.92}Z`,
      };
    case "document":
      return {
        d: `M0 0H${w}V${h * 0.86}C${w * 0.75} ${h * 0.7} ${w * 0.5} ${h * 0.74} ${w * 0.4} ${h * 0.86}C${w * 0.26} ${h * 1.02} ${w * 0.1} ${h} 0 ${h * 0.92}Z`,
      };
    case "documents":
      return {
        d: `M0 ${h * 0.12}H${w * 0.04}V${h * 0.06}H${w * 0.08}V0H${w}V${h * 0.78}H${w * 0.96}V${h * 0.84}H${w * 0.92}V${h * 0.92}C${w * 0.7} ${h * 0.78} ${w * 0.46} ${h * 0.8} ${w * 0.36} ${h * 0.92}C${w * 0.24} ${h * 1.04} ${w * 0.1} ${h} 0 ${h * 0.95}Z`,
        inner: `M${w * 0.04} ${h * 0.12}H${w * 0.92}V${h * 0.84}M${w * 0.08} ${h * 0.06}H${w * 0.96}V${h * 0.78}`,
      };
    case "subprocess":
      return { d: rr(2), inner: `M${Math.min(14, w * 0.1)} 0V${h}M${w - Math.min(14, w * 0.1)} 0V${h}` };
    case "storage":
      return { d: rr(2), inner: `M${Math.min(16, w * 0.12)} 0V${h}M0 ${Math.min(16, h * 0.2)}H${w}` };
    case "manualInput":
      return {
        d: poly([
          [0, h * 0.28],
          [w, 0],
          [w, h],
          [0, h],
        ]),
      };
    case "delay":
      return { d: `M0 0H${w - h / 2}A${h / 2} ${h / 2} 0 0 1 ${w - h / 2} ${h}H0Z` };
    case "display":
      return { d: `M0 ${h / 2}L${k} 0H${w - k}A${k} ${h / 2} 0 0 1 ${w - k} ${h}H${k}Z` };
    case "speech": {
      const b = h * 0.8;
      return {
        d: `M10 0H${w - 10}A10 10 0 0 1 ${w} 10V${b - 10}A10 10 0 0 1 ${w - 10} ${b}H${w * 0.42}L${w * 0.24} ${h}V${b}H10A10 10 0 0 1 0 ${b - 10}V10A10 10 0 0 1 10 0Z`,
      };
    }
    case "note": {
      const c = Math.min(20, w * 0.2);
      return {
        d: poly([
          [0, 0],
          [w - c, 0],
          [w, c],
          [w, h],
          [0, h],
        ]),
        inner: `M${w - c} 0V${c}H${w}`,
      };
    }
    case "actor": {
      const r = Math.min(w, h) * 0.2;
      return {
        d: `M${w / 2 - r} ${r}A${r} ${r} 0 1 1 ${w / 2 + r} ${r}A${r} ${r} 0 1 1 ${w / 2 - r} ${r}Z M${w * 0.14} ${h}C${w * 0.14} ${h * 0.42} ${w * 0.86} ${h * 0.42} ${w * 0.86} ${h}Z`,
      };
    }
    case "server":
      return {
        d: rr(6),
        inner: `M0 ${h / 3}H${w}M0 ${(h * 2) / 3}H${w}M${w - 24} ${h / 6}H${w - 12}M${w - 24} ${h / 2}H${w - 12}M${w - 24} ${(h * 5) / 6}H${w - 12}`,
      };
    case "braceLeft":
      return {
        d: `M${w} 0C${w * 0.3} 0 ${w * 0.7} ${h / 2} 0 ${h / 2}C${w * 0.7} ${h / 2} ${w * 0.3} ${h} ${w} ${h}`,
        open: true,
      };
    case "braceRight":
      return {
        d: `M0 0C${w * 0.7} 0 ${w * 0.3} ${h / 2} ${w} ${h / 2}C${w * 0.3} ${h / 2} ${w * 0.7} ${h} 0 ${h}`,
        open: true,
      };
  }
}
