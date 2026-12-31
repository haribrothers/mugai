import type { CanvasColor, CanvasLook } from "#lib/canvas";

/** A side of a thing on the canvas, where a line can hold on: top, right, bottom, left. */
export type Side = "t" | "r" | "b" | "l";
export interface Point {
  x: number;
  y: number;
}
export interface Box extends Point {
  w: number;
  h: number;
}
/** What a canvas keeps for one line. */
export interface ConnectorProps {
  /** Default: curve. */
  route?: "curve" | "elbow" | "straight";
  /** Default: none. */
  start?: "none" | "arrow" | "dot";
  /** Default: arrow. */
  end?: "none" | "arrow" | "dot";
  /** Default: 2. */
  weight?: 1 | 2 | 4;
  dash?: boolean;
  /** Without one: the line of paper. */
  ink?: Exclude<CanvasColor, "none" | "paper">;
  /** Dots travel along it, to show traffic. */
  flow?: boolean;
  /** The label. */
  text?: string;
  /** Of the label, in px. Default: 12.5, or 14 in Sketch. */
  size?: number;
  /** Its own look. Without one it follows the canvas. */
  look?: CanvasLook;
  /** How far the middle of the line was pulled from halfway, in px. */
  bend?: [number, number];
}
/** Where a line starts and stops, and the side it leaves and arrives by. */
export interface LineEnds {
  from: Point;
  to: Point;
  leaves: Side;
  arrives: Side;
}
export interface LinePath {
  d: string;
  /** Its middle, where the label stands. */
  middle: Point;
  /** Which way the marks at its two ends point, in degrees. */
  turns: [number, number];
  /** Its corners, or its two ends. */
  corners: Point[];
}

const ways: Record<Side, Point> = {
  l: { x: -1, y: 0 },
  r: { x: 1, y: 0 },
  t: { x: 0, y: -1 },
  b: { x: 0, y: 1 },
};
const inward: Record<Side, number> = { l: 0, t: 90, r: 180, b: 270 };
const flat = (side: Side) => side === "l" || side === "r";
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a: Point, b: Point, f: number): Point => ({
  x: a.x + (b.x - a.x) * f,
  y: a.y + (b.y - a.y) * f,
});
const along = (p: Point, way: Point, n: number): Point => ({ x: p.x + way.x * n, y: p.y + way.y * n });
const angle = (a: Point, b: Point) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
const at = (p: Point) => `${p.x} ${p.y}`;

/** The point on a thing's side that a line holds on to. */
export function sidePoint(box: Box, side: Side): Point {
  if (side === "t") return { x: box.x + box.w / 2, y: box.y };
  if (side === "b") return { x: box.x + box.w / 2, y: box.y + box.h };
  if (side === "l") return { x: box.x, y: box.y + box.h / 2 };
  return { x: box.x + box.w, y: box.y + box.h / 2 };
}
/** The two sides of two things that face each other. */
export function facingSides(a: Box, b: Box): [Side, Side] {
  const dx = b.x + b.w / 2 - (a.x + a.w / 2);
  const dy = b.y + b.h / 2 - (a.y + a.h / 2);
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? ["r", "l"] : ["l", "r"];
  return dy > 0 ? ["b", "t"] : ["t", "b"];
}

const gap = 20;
/** The corners of a line with right angles only. It leaves and arrives a little way out from the things it joins. */
function rightAngles({ from, to, leaves, arrives }: LineEnds, [dx, dy]: [number, number]): Point[] {
  const out = ways[leaves];
  const back = ways[arrives];
  const a = along(from, out, gap);
  const z = along(to, back, gap);
  const key = flat(leaves)
    ? a.x === z.x && a.y !== z.y
      ? "y"
      : "x"
    : a.y === z.y && a.x !== z.x
      ? "x"
      : "y";
  const other = key === "x" ? "y" : "x";
  const way = a[key] < z[key] ? 1 : -1;
  let turns: Point[];
  if (out[key] * back[key] === -1) {
    const half = along(mix(from, to, 0.5), { x: dx, y: dy }, 1);
    const upright = [
      { x: half.x, y: a.y },
      { x: half.x, y: z.y },
    ];
    const level = [
      { x: a.x, y: half.y },
      { x: z.x, y: half.y },
    ];
    turns = (out[key] === way) === (key === "x") ? upright : level;
  } else {
    const first = { x: a.x, y: z.y };
    const second = { x: z.x, y: a.y };
    if (key === "x") turns = [out.x === way ? second : first];
    else turns = [out.y === way ? first : second];
    if (leaves !== arrives) {
      const same = out[key] === back[other];
      const past = a[other] > z[other];
      const before = a[other] < z[other];
      const wrong = out[key] === 1 ? (same ? before : past) : same ? past : before;
      if (wrong) turns = [key === "x" ? first : second];
    }
  }
  return straightened([from, a, ...turns, z, to]);
}
/** Without repeats, and without points in the middle of a straight run. */
function straightened(list: Point[]): Point[] {
  const kept: Point[] = [];
  for (const p of list) {
    const a = kept.at(-1);
    const b = kept.at(-2);
    if (a && far(a, p) < 0.5) continue;
    const inRow = (k: "x" | "y") => a && b && Math.abs(a[k] - b[k]) < 0.5 && Math.abs(a[k] - p[k]) < 0.5;
    if (inRow("x") || inRow("y")) kept.pop();
    kept.push(p);
  }
  return kept;
}
/** A line through these points, with round corners. */
function rounded(points: Point[], size: number): string {
  const last = points.length - 1;
  return points.reduce((d, p, i) => {
    const before = points[i - 1];
    const after = points[i + 1];
    if (!before) return `M${at(p)}`;
    if (!after || i === last) return `${d}L${at(p)}`;
    const r = Math.min(far(before, p) / 2, far(p, after) / 2, size);
    return `${d}L${at(mix(p, before, r / (far(before, p) || 1)))}Q${at(p)} ${at(mix(p, after, r / (far(p, after) || 1)))}`;
  }, "");
}
function halfway(points: Point[]): Point {
  const parts = points.slice(1).map((b, i) => ({ a: points[i] ?? b, b }));
  let left = parts.reduce((n, { a, b }) => n + far(a, b), 0) / 2;
  for (const { a, b } of parts) {
    const n = far(a, b);
    if (n >= left) return mix(a, b, n ? left / n : 0);
    left -= n;
  }
  return points[0] ?? { x: 0, y: 0 };
}

/** The line itself, whatever its route is and however it was bent. */
export function linePath(ends: LineEnds, line: Pick<ConnectorProps, "route" | "bend">): LinePath {
  const { from, to, leaves, arrives } = ends;
  const sides: [number, number] = [inward[leaves], inward[arrives]];
  if (line.route === "elbow") {
    const corners = rightAngles(ends, line.bend ?? [0, 0]);
    return { d: rounded(corners, 12), middle: halfway(corners), turns: sides, corners };
  }
  const corners = [from, to];
  const straight = line.route === "straight";
  if (!line.bend) {
    if (straight)
      return {
        d: `M${at(from)}L${at(to)}`,
        middle: mix(from, to, 0.5),
        turns: [angle(to, from), angle(from, to)],
        corners,
      };
    // How far a curve runs on before it turns: half the way when it leaves towards the other end, a little when it leaves away from it.
    const reach = (p: Point, side: Side, end: Point) => {
      const way = ways[side];
      const n = (end.x - p.x) * way.x + (end.y - p.y) * way.y;
      return along(p, way, n >= 0 ? n / 2 : 8 * Math.sqrt(-n));
    };
    const a = reach(from, leaves, to);
    const b = reach(to, arrives, from);
    const mid = (k: "x" | "y") => (from[k] + 3 * a[k] + 3 * b[k] + to[k]) / 8;
    return {
      d: `M${at(from)}C${at(a)} ${at(b)} ${at(to)}`,
      middle: { x: mid("x"), y: mid("y") },
      turns: sides,
      corners,
    };
  }
  const half = mix(from, to, 0.5);
  const m = { x: half.x + line.bend[0], y: half.y + line.bend[1] };
  if (straight)
    return {
      d: rounded([from, m, to], 6),
      middle: m,
      turns: [angle(m, from), angle(m, to)],
      corners: [from, m, to],
    };
  // Two curves that meet in the middle without a kink.
  const span = far(from, to);
  const way = span > 1 ? { x: (to.x - from.x) / span, y: (to.y - from.y) / span } : { x: 1, y: 0 };
  const pull = (n: number) => Math.min(n * 0.45, Math.max(span * 0.4, n * 0.2));
  const before = far(from, m);
  const after = far(m, to);
  const a = along(from, ways[leaves], before * 0.5);
  const b = along(m, way, -pull(before));
  const c = along(m, way, pull(after));
  const e = along(to, ways[arrives], after * 0.5);
  return {
    d: `M${at(from)}C${at(a)} ${at(b)} ${at(m)}C${at(c)} ${at(e)} ${at(to)}`,
    middle: m,
    turns: sides,
    corners: [from, m, to],
  };
}
