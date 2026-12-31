import type { Point } from "#lib/canvas-line";

/** Draws a path as a hand would: every stroke twice, each a little off. The same id always wobbles the same way. */
export interface SketchOptions {
  /** Lines across the inside too. */
  fill?: boolean;
  /** How far the hand strays. Default: 1.1. */
  loose?: number;
}
type Piece = { line: [Point, Point] } | { curve: [Point, Point, Point, Point] };

function chance(id: string) {
  let seed = 1;
  for (const c of id) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
  seed ||= 1;
  return () => {
    seed = Math.imul(48271, seed);
    return ((2 ** 31 - 1) & seed) / 2 ** 31;
  };
}

/** An arc of an ellipse as curves of a quarter turn at most. */
function arc(from: Point, r: Point, large: boolean, sweep: boolean, to: Point): Piece[] {
  const dx = (from.x - to.x) / 2;
  const dy = (from.y - to.y) / 2;
  if (!r.x || !r.y || (!dx && !dy)) return [];
  const grow = Math.max(1, Math.hypot(dx / r.x, dy / r.y));
  const rx = r.x * grow;
  const ry = r.y * grow;
  const n = (dx * ry) ** 2 + (dy * rx) ** 2;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, ((rx * ry) ** 2 - n) / n));
  const c = { x: (k * rx * dy) / ry + (from.x + to.x) / 2, y: (-k * ry * dx) / rx + (from.y + to.y) / 2 };
  const start = Math.atan2((from.y - c.y) / ry, (from.x - c.x) / rx);
  let turn = Math.atan2((to.y - c.y) / ry, (to.x - c.x) / rx) - start;
  if (sweep && turn < 0) turn += Math.PI * 2;
  if (!sweep && turn > 0) turn -= Math.PI * 2;
  const count = Math.ceil(Math.abs(turn) / (Math.PI / 2) - 0.001);
  const step = turn / count;
  const t = (4 / 3) * Math.tan(step / 4);
  return Array.from({ length: count }, (_, i): Piece => {
    const a = start + i * step;
    const b = a + step;
    const spot = (angle: number, lead: number): Point => ({
      x: c.x + rx * (Math.cos(angle) - lead * Math.sin(angle)),
      y: c.y + ry * (Math.sin(angle) + lead * Math.cos(angle)),
    });
    return { curve: [spot(a, 0), spot(a, t), spot(b, -t), spot(b, 0)] };
  });
}
/** The lines and curves of a path with absolute M, L, H, V, C, Q, A and Z in it. */
function pieces(d: string): Piece[] {
  const all: Piece[] = [];
  let start: Point = { x: 0, y: 0 };
  let now = start;
  const line = (to: Point) => {
    if (to.x !== now.x || to.y !== now.y) all.push({ line: [now, to] });
    now = to;
  };
  const sizes: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, A: 7, Z: 0 };
  for (const [, letter = "", rest = ""] of d.matchAll(/([MLHVCQAZ])([^MLHVCQAZ]*)/g)) {
    const numbers = (rest.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/g) ?? []).map(Number);
    const size = sizes[letter] ?? 0;
    if (letter === "Z") line(start);
    for (let i = 0; size && i + size <= numbers.length; i += size) {
      const n = (k: number) => numbers[i + k] ?? 0;
      const p = (k: number): Point => ({ x: n(k), y: n(k + 1) });
      if (letter === "M" && i === 0) {
        start = p(0);
        now = start;
      } else if (letter === "M" || letter === "L") line(p(0));
      else if (letter === "H") line({ x: n(0), y: now.y });
      else if (letter === "V") line({ x: now.x, y: n(0) });
      else if (letter === "C") {
        all.push({ curve: [now, p(0), p(2), p(4)] });
        now = p(4);
      } else if (letter === "Q") {
        const c = p(0);
        const to = p(2);
        const near = (end: Point): Point => ({
          x: end.x + ((c.x - end.x) * 2) / 3,
          y: end.y + ((c.y - end.y) * 2) / 3,
        });
        all.push({ curve: [now, near(now), near(to), to] });
        now = to;
      } else if (letter === "A") {
        all.push(...arc(now, p(0), n(3) === 1, n(4) === 1, p(5)));
        now = p(5);
      }
    }
  }
  return all;
}
const r1 = (n: number) => Math.round(n * 10) / 10;
const pt = (p: Point) => `${r1(p.x)} ${r1(p.y)}`;

export function sketchPath(
  id: string,
  d: string,
  { fill, loose = 1.1 }: SketchOptions = {},
): { line: string[]; hatch: string[] } {
  const random = chance(id);
  const off = (n: number, gain = 1) => loose * gain * (random() * 2 - 1) * n;
  const stroke = ([a, b]: [Point, Point], second: boolean, free: boolean) => {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const gain = length < 200 ? 1 : length > 500 ? 0.4 : -0.0016668 * length + 1.233334;
    const most = Math.min(2, length / 10) / (second ? 2 : 1);
    const lead = 0.2 + random() * 0.2;
    const bow = { x: off((1.2 * 2 * (b.y - a.y)) / 200, gain), y: off((1.2 * 2 * (a.x - b.x)) / 200, gain) };
    const spot = (f: number): Point => ({
      x: bow.x + a.x + (b.x - a.x) * f + off(most, gain),
      y: bow.y + a.y + (b.y - a.y) * f + off(most, gain),
    });
    const end = (p: Point): Point => (free ? { x: p.x + off(most, gain), y: p.y + off(most, gain) } : p);
    return `M${pt(end(a))}C${pt(spot(lead))} ${pt(spot(lead * 2))} ${pt(end(b))}`;
  };
  const list = pieces(d);
  const line = [false, true].map((second) =>
    list
      .map((piece) => {
        if ("line" in piece) return stroke(piece.line, second, false);
        const [a, b, c, e] = piece.curve;
        const stray = (p: Point): Point => ({
          x: p.x + off(second ? 2.3 : 2),
          y: p.y + off(second ? 2.3 : 2),
        });
        return `M${pt(a)}C${pt(stray(b))} ${pt(stray(c))} ${pt(e)}`;
      })
      .join(""),
  );
  if (!fill) return { line, hatch: [] };
  const hatch = hatching(list).map((l) => stroke(l, false, true) + stroke(l, true, true));
  return { line, hatch: [hatch.join("")] };
}

const slope = (-41 * Math.PI) / 180;
/** Slanting lines, six apart, wherever they are inside the outline. */
function hatching(list: Piece[]): [Point, Point][] {
  const turn = (p: Point, by: number): Point => ({
    x: p.x * Math.cos(by) - p.y * Math.sin(by),
    y: p.x * Math.sin(by) + p.y * Math.cos(by),
  });
  const edges = list
    .flatMap((piece): [Point, Point][] => {
      if ("line" in piece) return [piece.line];
      const [a, b, c, e] = piece.curve;
      const on = (t: number): Point => {
        const u = 1 - t;
        const sum = (k: "x" | "y") =>
          u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * e[k];
        return { x: sum("x"), y: sum("y") };
      };
      return Array.from({ length: 12 }, (_, i) => [on(i / 12), on((i + 1) / 12)]);
    })
    .map(([a, b]): [Point, Point] => [turn(a, -slope), turn(b, -slope)]);
  const heights = edges.flatMap(([a, b]) => [a.y, b.y]);
  const lines: [Point, Point][] = [];
  for (let y = Math.min(...heights) + 3; y < Math.max(...heights); y += 6) {
    const hits = edges
      .filter(([a, b]) => a.y <= y !== b.y <= y)
      .map(([a, b]) => a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y))
      .sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2)
      lines.push([turn({ x: hits[i] ?? 0, y }, slope), turn({ x: hits[i + 1] ?? 0, y }, slope)]);
  }
  return lines;
}
