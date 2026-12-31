import type { CanvasColor } from "#lib/canvas";
import type { Box, Point } from "#lib/canvas-line";
import { clamp } from "#lib/utils";

/** On a floor plan one unit of the canvas is one centimetre, for walls and furniture alike. */
export type PlanUnit = "m" | "ft";
export interface PlanCorner {
  id: string;
  x: number;
  y: number;
}
/** A straight piece of wall between two corners, `t` thick. Its place is the middle of its thickness. */
export interface PlanWall {
  id: string;
  a: string;
  z: string;
  t: number;
}
export const openingWidths = {
  door: 90,
  "double-door": 160,
  "sliding-door": 180,
  "folding-door": 180,
  "garage-door": 250,
  opening: 100,
  window: 150,
  "bay-window": 200,
};
export type OpeningKind = keyof typeof openingWidths;
export const openingKinds = Object.keys(openingWidths) as OpeningKind[];
/** A door, a window or a gap in a wall. */
export interface PlanOpening {
  id: string;
  wall: string;
  /** How far its middle is from the wall's first corner. */
  at: number;
  w: number;
  kind: OpeningKind;
  /** It opens to the other side of the wall. */
  side?: boolean;
  /** It is hinged at the other end. */
  swing?: boolean;
}
/** What a room is called, and where its name stands. The walls around that place make the room. */
export interface PlanRoom {
  id: string;
  x: number;
  y: number;
  name: string;
  fill?: CanvasColor;
}
/** A measured line. It is drawn `off` beside what it measures. */
export interface PlanMeasure {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  off: number;
  /** The corners its ends hold on to. */
  a?: string;
  z?: string;
}
export interface FloorPlanData {
  title: string;
  unit: PlanUnit;
  /** Count areas between the walls, or up to the middle of them. */
  area: "inside" | "middle";
  corners: PlanCorner[];
  walls: PlanWall[];
  openings: PlanOpening[];
  rooms: PlanRoom[];
  lines: PlanMeasure[];
  /** Whether names, areas and measurements show. They do unless this is false. */
  names?: boolean;
  sizes?: boolean;
  measures?: boolean;
  /** A picture under the walls to draw over. */
  trace?: { src: string; x: number; y: number; w: number; h: number; hidden?: boolean };
  /** The table that lists the furniture. */
  listId?: string;
  /** The ground around the plan. Left out, it follows from the walls. */
  box?: Box;
}
export type FloorPart = { kind: "wall" | "opening" | "room" | "line"; id: string };
export const wallSizes = { thin: 8, normal: 14, thick: 23 };

const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const cross = (ax: number, ay: number, bx: number, by: number) => ax * by - ay * bx;
const tenth = (n: number) => Math.round(n * 10) / 10;

// Words for sizes.
const digits = (n: number, places: number) =>
  n.toLocaleString("en", { minimumFractionDigits: places, maximumFractionDigits: places });
export function lengthText(cm: number, unit: PlanUnit) {
  if (unit === "m") return `${digits(cm / 100, 2)} m`;
  const inches = Math.round(cm / 2.54);
  const feet = Math.floor(inches / 12);
  return feet ? `${feet}′ ${inches % 12}″` : `${inches}″`;
}
export interface AreaWords {
  squareMetres: (n: string) => string;
  squareFeet: (n: string) => string;
}
export const areaText = (cm2: number, unit: PlanUnit, words: AreaWords) =>
  unit === "m" ? words.squareMetres(digits(cm2 / 1e4, 1)) : words.squareFeet(digits(cm2 / 929.0304, 0));
/** Furniture is sold in centimetres, and in inches where feet are used. */
export const sizeText = (w: number, d: number, unit: PlanUnit) =>
  unit === "m" ? `${Math.round(w)} × ${Math.round(d)} cm` : `${lengthText(w, unit)} × ${lengthText(d, unit)}`;

const amount = "(\\d+(?:\\.\\d+)?|\\.\\d+)";
/** How a length can be written, and how many centimetres each number in it stands for. */
const spellings: [RegExp, number, number?][] = [
  [new RegExp(`^${amount}\\s*mm$`), 0.1],
  [new RegExp(`^${amount}\\s*cm$`), 1],
  [new RegExp(`^${amount}\\s*(?:m|metres?|meters?)$`), 100],
  [new RegExp(`^${amount}\\s*(?:'|ft|feet|foot)\\s*(?:${amount}\\s*(?:"|in|inch|inches)?)?$`), 30.48, 2.54],
  [new RegExp(`^${amount}\\s*(?:"|in|inch|inches)$`), 2.54],
];
/** Reads "4.1", "4,1 m", "410 cm", `13' 5"`, "13 5" and "161 in" as centimetres. `bare` is what a number alone means. */
export function readLength(text: string, unit: PlanUnit, bare: "cm" | "unit" = "unit"): number | null {
  const typed = text
    .trim()
    .toLowerCase()
    .replace(/[′’]/g, "'")
    .replace(/[″”]/g, '"')
    .replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2")
    .replace(/,/g, "");
  const small = bare === "cm";
  const alone = unit === "m" ? (small ? 1 : 100) : small ? 2.54 : 30.48;
  const all: typeof spellings = [...spellings, [new RegExp(`^${amount}$`), alone]];
  if (unit === "ft") all.push([new RegExp(`^${amount}\\s+${amount}$`), 30.48, 2.54]);
  for (const [form, first, second = 0] of all) {
    const hit = typed.match(form);
    if (!hit) continue;
    const cm = Number(hit[1]) * first + Number(hit[2] ?? 0) * second;
    return cm > 0 && cm < 1e5 ? Math.round(cm * 100) / 100 : null;
  }
  return null;
}

// What follows from the walls: their outlines, and the rooms between them.
/** One side of a wall, walked with the room on the right hand. */
interface Side {
  wall: PlanWall;
  from: PlanCorner;
  to: PlanCorner;
  dx: number;
  dy: number;
  angle: number;
  twin: Side;
  next: Side;
  start: Point;
  end: Point;
}
/** Where two lines meet, each given by a place and a direction. */
function meet(p: Point, dx: number, dy: number, q: Point, ex: number, ey: number): Point | null {
  const c = cross(dx, dy, ex, ey);
  if (Math.abs(c) < 0.02) return null;
  const k = cross(q.x - p.x, q.y - p.y, ex, ey) / c;
  return { x: p.x + dx * k, y: p.y + dy * k };
}
const beside = (at: Point, s: Side): Point => ({
  x: at.x - (s.dy * s.wall.t) / 2,
  y: at.y + (s.dx * s.wall.t) / 2,
});
function sidesOf(plan: FloorPlanData) {
  const byId = new Map(plan.corners.map((c) => [c.id, c]));
  const at = new Map<string, Side[]>();
  const all: Side[] = [];
  for (const wall of plan.walls) {
    const a = byId.get(wall.a);
    const z = byId.get(wall.z);
    if (!a || !z || far(a, z) < 0.5) continue;
    const side = (from: PlanCorner, to: PlanCorner) => {
      const dx = (to.x - from.x) / far(a, z);
      const dy = (to.y - from.y) / far(a, z);
      return {
        wall,
        from,
        to,
        dx,
        dy,
        angle: Math.atan2(dy, dx),
        start: from,
        end: to,
      } as Partial<Side> as Side;
    };
    const one = side(a, z);
    const other = side(z, a);
    one.twin = other;
    other.twin = one;
    for (const s of [one, other]) {
      all.push(s);
      at.set(s.from.id, [...(at.get(s.from.id) ?? []), s]);
    }
  }
  for (const list of at.values()) list.sort((p, q) => p.angle - q.angle);
  for (const s of all) {
    // Turning as far right as possible keeps the same room on the right hand.
    const list = at.get(s.to.id) ?? [];
    const next = list[(list.indexOf(s.twin) + list.length - 1) % list.length] ?? s.twin;
    s.next = next;
    const p = beside(s.to, s);
    const q = beside(s.to, next);
    const corner = next === s.twin ? null : meet(p, s.dx, s.dy, q, next.dx, next.dy);
    const near = corner && far(corner, s.to) < 5 * Math.max(s.wall.t, next.wall.t);
    s.end = near ? corner : p;
    next.start = near ? corner : q;
  }
  return { all, at };
}
const twice = (p: Point[]) =>
  p.reduce((sum, a, i) => {
    const b = p[(i + 1) % p.length] ?? a;
    return sum + cross(a.x, a.y, b.x, b.y);
  }, 0);
const areaIn = (p: Point[]) => twice(p) / 2;
function within(at: Point, p: Point[]) {
  let on = false;
  p.forEach((a, i) => {
    const b = p[(i + p.length - 1) % p.length] ?? a;
    if (a.y > at.y !== b.y > at.y && at.x < ((b.x - a.x) * (at.y - a.y)) / (b.y - a.y) + a.x) on = !on;
  });
  return on;
}
const toEdge = (at: Point, p: Point[]) =>
  Math.min(
    ...p.map((a, i) => {
      const b = p[(i + 1) % p.length] ?? a;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l = dx * dx + dy * dy;
      const k = l ? clamp(((at.x - a.x) * dx + (at.y - a.y) * dy) / l, 0, 1) : 0;
      return Math.hypot(at.x - a.x - k * dx, at.y - a.y - k * dy);
    }),
  );
export function around(p: Point[]): Box {
  const xs = p.map((q) => q.x);
  const ys = p.map((q) => q.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
export interface Room extends Box {
  /** The ids of the walls around it. */
  key: string;
  /** The floor between the walls, and up to the middle of them. */
  floor: Point[];
  middle: Point[];
  holes: Point[][];
  inside: number;
  full: number;
  tag?: PlanRoom;
  /** Where its name stands. */
  name: Point;
}
export interface FloorShape {
  rooms: Room[];
  walls: Map<string, string>;
  /** Fills the places where three or more walls meet. */
  joints: string[];
}
export const pathOf = (p: Point[]) => `M${p.map((q) => `${tenth(q.x)} ${tenth(q.y)}`).join("L")}Z`;

/** The place with the most floor around it. The middle is where people look first, so another place has to be clearly better. */
function roomy(floor: Point[], holes: Point[][]): Point {
  const box = around(floor);
  const free = (at: Point) =>
    within(at, floor) && !holes.some((h) => within(at, h))
      ? Math.min(...[floor, ...holes].map((p) => toEdge(at, p)))
      : -1;
  let best = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  let most = free(best);
  if (most >= Math.min(box.w, box.h) * 0.42) return best;
  for (let i = 1; i < 14; i++)
    for (let k = 1; k < 14; k++) {
      const at = { x: box.x + (box.w * i) / 14, y: box.y + (box.h * k) / 14 };
      if (free(at) > most + 1) {
        most = free(at);
        best = at;
      }
    }
  return best;
}
const known = new WeakMap<FloorPlanData, FloorShape>();
/** Everything that follows from the walls. */
export function shapeOf(plan: FloorPlanData): FloorShape {
  const was = known.get(plan);
  if (was) return was;
  const { all, at } = sidesOf(plan);
  /** Walls that hang together have the same number. */
  const piece = new Map<string, number>();
  for (const start of at.keys()) {
    if (piece.has(start)) continue;
    const n = piece.size + 1;
    const todo = [start];
    piece.set(start, n);
    for (let id = todo.pop(); id; id = todo.pop())
      for (const s of at.get(id) ?? [])
        if (!piece.has(s.to.id)) {
          piece.set(s.to.id, n);
          todo.push(s.to.id);
        }
  }
  const rooms: (Room & { piece: number })[] = [];
  const outer: { middle: Point[]; line: Point[]; piece: number }[] = [];
  const seen = new Set<Side>();
  for (const first of all) {
    if (seen.has(first)) continue;
    const loop: Side[] = [];
    for (let s = first; !seen.has(s); s = s.next) {
      seen.add(s);
      loop.push(s);
    }
    const middle = loop.map((s): Point => ({ x: s.from.x, y: s.from.y }));
    const line = loop.flatMap((s) => (s.end === s.next.start ? [s.end] : [s.end, s.next.start]));
    const full = areaIn(middle);
    const own = piece.get(first.from.id) ?? 0;
    if (full <= 1) {
      outer.push({ middle, line, piece: own });
      continue;
    }
    const inside = areaIn(line);
    if (inside < 400) continue;
    const key = loop
      .map((s) => s.wall.id)
      .sort()
      .join();
    rooms.push({
      ...around(line),
      key,
      floor: line,
      middle,
      holes: [],
      inside,
      full,
      name: { x: 0, y: 0 },
      piece: own,
    });
  }
  const smallFirst = [...rooms].sort((p, q) => p.full - q.full);
  // Walls that stand by themselves in a room take their space from it.
  for (const o of outer) {
    const spot = o.middle[0];
    const room = spot && smallFirst.find((r) => r.piece !== o.piece && within(spot, r.floor));
    if (!room) continue;
    room.holes.push(o.line);
    room.inside -= Math.abs(areaIn(o.line));
    room.full -= Math.abs(areaIn(o.middle));
  }
  const left = [...plan.rooms];
  for (const room of smallFirst) {
    const i = left.findIndex((tag) => within(tag, room.middle));
    if (i >= 0) room.tag = left.splice(i, 1)[0];
    room.name = room.tag ? { x: room.tag.x, y: room.tag.y } : roomy(room.floor, room.holes);
  }
  const walls = new Map<string, string>();
  for (const s of all)
    if (!walls.has(s.wall.id)) walls.set(s.wall.id, pathOf([s.start, s.end, s.twin.start, s.twin.end]));
  const joints = [...at.values()].flatMap((list) =>
    list.length > 2 ? [pathOf(list.flatMap((s) => [s.twin.end, s.start]))] : [],
  );
  const shape = { rooms, walls, joints };
  known.set(plan, shape);
  return shape;
}
export const areaOf = (room: Room, plan: FloorPlanData) => (plan.area === "inside" ? room.inside : room.full);
/** Whether a room has four straight sides, so that it has a width and a depth. */
export const square = (room: Room) =>
  !room.holes.length && Math.abs(room.w * room.h - room.inside) < room.inside * 0.004;

export function endsOf(plan: FloorPlanData, wall: PlanWall): [PlanCorner, PlanCorner] | null {
  const a = plan.corners.find((c) => c.id === wall.a);
  const z = plan.corners.find((c) => c.id === wall.z);
  return a && z ? [a, z] : null;
}
export function wallLength(plan: FloorPlanData, wall: PlanWall) {
  const ends = endsOf(plan, wall);
  return ends ? far(...ends) : 0;
}
/** Where an opening is and which way it faces, for a group around it. */
export function openingAt(plan: FloorPlanData, o: Pick<PlanOpening, "wall" | "at" | "side" | "swing">) {
  const wall = plan.walls.find((w) => w.id === o.wall);
  const ends = wall && endsOf(plan, wall);
  if (!wall || !ends) return null;
  const [a, z] = ends;
  const l = far(a, z) || 1;
  const x = a.x + ((z.x - a.x) / l) * o.at;
  const y = a.y + ((z.y - a.y) / l) * o.at;
  const turn = (Math.atan2(z.y - a.y, z.x - a.x) * 180) / Math.PI;
  const move = `translate(${x} ${y}) rotate(${turn}) scale(${o.swing ? -1 : 1} ${o.side ? -1 : 1})`;
  return { x, y, turn, t: wall.t, move };
}
/** The two ends of a measured line as it is drawn, beside what it measures. */
export function lineEnds(l: Omit<PlanMeasure, "id">): [Point, Point] {
  const long = Math.hypot(l.x2 - l.x1, l.y2 - l.y1) || 1;
  const x = (-(l.y2 - l.y1) / long) * l.off;
  const y = ((l.x2 - l.x1) / long) * l.off;
  return [
    { x: l.x1 + x, y: l.y1 + y },
    { x: l.x2 + x, y: l.y2 + y },
  ];
}
/** The ground a plan takes, with room around its walls and measurements. */
export function planBox(plan: FloorPlanData): Box {
  if (plan.box) return plan.box;
  const t = plan.trace;
  const all: Point[] = [...plan.corners, ...plan.lines.flatMap(lineEnds)];
  if (t && !t.hidden) all.push(t, { x: t.x + t.w, y: t.y + t.h });
  if (!all.length) return { x: 0, y: 0, w: 640, h: 480 };
  const box = around(all);
  const pad = 60;
  return { x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 };
}
/** Where a part is, for the bar that stands over it. */
export function partBox(plan: FloorPlanData, part: FloorPart): Box | null {
  const grown = (box: Box, by: number) => ({
    x: box.x - by,
    y: box.y - by,
    w: box.w + by * 2,
    h: box.h + by * 2,
  });
  if (part.kind === "wall") {
    const wall = plan.walls.find((w) => w.id === part.id);
    const ends = wall && endsOf(plan, wall);
    return ends ? grown(around(ends), wall.t / 2) : null;
  }
  if (part.kind === "opening") {
    const o = plan.openings.find((q) => q.id === part.id);
    const at = o && openingAt(plan, o);
    if (!at) return null;
    const up = Math.abs(Math.sin((at.turn * Math.PI) / 180)) * (o.w / 2) + at.t / 2;
    return { x: at.x, y: at.y - up, w: 0, h: up * 2 };
  }
  if (part.kind === "line") {
    const line = plan.lines.find((l) => l.id === part.id);
    return line ? around(lineEnds(line)) : null;
  }
  const room = shapeOf(plan).rooms.find((r) => r.key === part.id);
  return room ? { x: room.x, y: room.y - wallSizes.normal, w: room.w, h: room.h + wallSizes.normal } : null;
}

// Changing a plan.
/** Two walls in one line, with nothing else where they meet, become one. Corners without a wall go. */
function joined(plan: FloorPlanData): FloorPlanData {
  let { walls, openings } = plan;
  const byId = new Map(plan.corners.map((c) => [c.id, c]));
  for (const c of plan.corners) {
    const [p, q, more] = walls.filter((w) => w.a === c.id || w.z === c.id);
    if (!p || !q || more || p.t !== q.t) continue;
    const a = byId.get(p.a === c.id ? p.z : p.a);
    const z = byId.get(q.a === c.id ? q.z : q.a);
    if (!a || !z || a === z) continue;
    const long = far(a, z);
    const first = far(a, c);
    const last = far(c, z);
    if (Math.abs(cross(z.x - a.x, z.y - a.y, c.x - a.x, c.y - a.y)) / long > 0.6 || first + last > long + 1)
      continue;
    openings = openings.map((o) => {
      if (o.wall !== p.id && o.wall !== q.id) return o;
      const before = o.wall === p.id;
      const back = before ? p.a === c.id : q.z === c.id;
      const at = (before ? 0 : first) + (back ? (before ? first : last) - o.at : o.at);
      return { ...o, wall: p.id, at, ...(back && { side: !o.side, swing: !o.swing }) };
    });
    walls = walls.flatMap((w) => (w === p ? [{ ...p, a: a.id, z: z.id }] : w === q ? [] : [w]));
  }
  const used = new Set(walls.flatMap((w) => [w.a, w.z]));
  return { ...plan, corners: plan.corners.filter((c) => used.has(c.id)), walls, openings };
}
/** Puts right what hangs on the walls after they changed: doors fit, measurements follow, and every name is in its room. */
function settled(plan: FloorPlanData, before: FloorPlanData): FloorPlanData {
  const byId = new Map(plan.corners.map((c) => [c.id, c]));
  const openings = plan.openings.flatMap((o) => {
    const wall = plan.walls.find((w) => w.id === o.wall);
    const long = wall ? wallLength(plan, wall) : 0;
    const room = long - (wall?.t ?? 0);
    if (!wall || room < 30) return [];
    const w = Math.min(o.w, room);
    return [{ ...o, w: tenth(w), at: tenth(clamp(o.at, (wall.t + w) / 2, long - (wall.t + w) / 2)) }];
  });
  const lines = plan.lines.map((l) => {
    const a = byId.get(l.a ?? "");
    const z = byId.get(l.z ?? "");
    return {
      ...l,
      a: a?.id,
      z: z?.id,
      ...(a && { x1: tenth(a.x), y1: tenth(a.y) }),
      ...(z && { x2: tenth(z.x), y2: tenth(z.y) }),
    };
  });
  const next: FloorPlanData = { ...plan, openings, lines, box: undefined };
  // The ground only grows, so that a plan stays where it is on the canvas.
  const ground = planBox(next);
  const old = planBox(before);
  const x = Math.min(ground.x, old.x);
  const y = Math.min(ground.y, old.y);
  next.box = {
    x,
    y,
    w: Math.max(ground.x + ground.w, old.x + old.w) - x,
    h: Math.max(ground.y + ground.h, old.y + old.h) - y,
  };
  const now = shapeOf(next).rooms;
  const were = shapeOf(before).rooms;
  const free = now.filter((r) => !r.tag);
  const middle = (r: Room): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  // A name whose walls moved away from it goes to the free room that is closest to its old one.
  const rooms = plan.rooms.flatMap((tag) => {
    if (now.some((r) => r.tag === tag)) return [tag];
    const was = were.find((r) => r.tag?.id === tag.id);
    const from = was ? middle(was) : tag;
    const [to] = free.sort((p, q) => far(middle(p), from) - far(middle(q), from));
    if (!to || far(middle(to), from) > 260) return [];
    free.splice(0, 1);
    return [{ ...tag, x: tenth(to.name.x), y: tenth(to.name.y) }];
  });
  return { ...next, rooms };
}
/** The walls in one straight line with this one that touch it. A side of a house moves as a whole. */
function runOf(plan: FloorPlanData, id: string) {
  const byId = new Map(plan.corners.map((c) => [c.id, c]));
  const first = plan.walls.find((w) => w.id === id);
  const ends = first && endsOf(plan, first);
  if (!ends) return null;
  const [a, z] = ends;
  const l = far(a, z);
  const dx = (z.x - a.x) / l;
  const dy = (z.y - a.y) / l;
  const straight = (c?: PlanCorner) => !!c && Math.abs(cross(dx, dy, c.x - a.x, c.y - a.y)) < 1;
  const corners = new Set([a.id, z.id]);
  const walls = new Set([id]);
  for (let more = true; more; ) {
    more = false;
    for (const w of plan.walls)
      if (
        !walls.has(w.id) &&
        (corners.has(w.a) || corners.has(w.z)) &&
        straight(byId.get(w.a)) &&
        straight(byId.get(w.z))
      ) {
        walls.add(w.id);
        corners.add(w.a);
        corners.add(w.z);
        more = true;
      }
  }
  return { corners, walls, dx, dy };
}
/** Moves a wall sideways. The walls that meet it get longer or shorter and keep their direction. Null when it would pass its neighbours. */
export function moveWall(plan: FloorPlanData, id: string, by: number): FloorPlanData | null {
  const run = runOf(plan, id);
  if (!run) return null;
  const byId = new Map(plan.corners.map((c) => [c.id, c]));
  const corners = plan.corners.map((c) => {
    if (!run.corners.has(c.id)) return c;
    const to = { x: c.x - run.dy * by, y: c.y + run.dx * by };
    const ways = plan.walls
      .filter((w) => !run.walls.has(w.id) && (w.a === c.id || w.z === c.id))
      .map((w) => {
        const o = byId.get(w.a === c.id ? w.z : w.a) ?? c;
        const l = far(o, c) || 1;
        return { x: (o.x - c.x) / l, y: (o.y - c.y) / l };
      });
    const [way] = ways;
    const same = way && ways.every((w) => Math.abs(cross(w.x, w.y, way.x, way.y)) < 0.01);
    return { ...c, ...((same && meet(to, run.dx, run.dy, c, way.x, way.y)) || to) };
  });
  const next = { ...plan, corners };
  const now = new Map(corners.map((c) => [c.id, c]));
  const turned = plan.walls.some((w) => {
    const [p, q, r, s] = [byId.get(w.a), byId.get(w.z), now.get(w.a), now.get(w.z)];
    return p && q && r && s && (s.x - r.x) * (q.x - p.x) + (s.y - r.y) * (q.y - p.y) < 10 * far(p, q);
  });
  return turned ? null : settled(next, plan);
}
/** Makes a wall this long. What stands at its far end moves along. */
export function setLength(plan: FloorPlanData, id: string, cm: number): FloorPlanData | null {
  const wall = plan.walls.find((w) => w.id === id);
  const ends = wall && endsOf(plan, wall);
  if (!ends) return null;
  const [a, z] = ends;
  const by = cm - far(a, z);
  const dx = (z.x - a.x) / far(a, z);
  const dy = (z.y - a.y) / far(a, z);
  const side = plan.walls.find((w) => {
    const other = w !== wall && (w.a === z.id || w.z === z.id) && endsOf(plan, w);
    if (!other) return false;
    const [p, q] = other;
    return Math.abs(cross(dx, dy, q.x - p.x, q.y - p.y)) / far(p, q) > 0.05;
  });
  if (side) {
    const run = runOf(plan, side.id);
    return run && moveWall(plan, side.id, by * (-run.dy * dx + run.dx * dy));
  }
  const corners = plan.corners.map((c) => (c === z ? { ...c, x: c.x + dx * by, y: c.y + dy * by } : c));
  return settled({ ...plan, corners }, plan);
}
/** Gives a room with four straight sides this width or depth, by moving its right or lower wall. */
export function setRoomSize(plan: FloorPlanData, room: Room, how: "x" | "y", cm: number) {
  const edge = Math.max(...room.middle.map((p) => p[how]));
  for (const id of room.key.split(",")) {
    const wall = plan.walls.find((w) => w.id === id);
    const ends = wall && endsOf(plan, wall);
    if (!ends?.every((c) => Math.abs(c[how] - edge) < 0.5)) continue;
    const [a, z] = ends;
    const by = cm - (how === "x" ? room.w : room.h);
    return moveWall(plan, id, by * (how === "x" ? -Math.sign(z.y - a.y) : Math.sign(z.x - a.x)));
  }
  return null;
}
/** Puts an opening at another place or gives it another width. It keeps clear of what else is in the wall, and null says that there is no room. */
export function setOpening(plan: FloorPlanData, id: string, change: { at?: number; w?: number }) {
  const was = plan.openings.find((o) => o.id === id);
  const wall = plan.walls.find((w) => w.id === was?.wall);
  if (!was || !wall) return null;
  const now = { ...was, ...change };
  const others = plan.openings.filter((o) => o.wall === wall.id && o !== was);
  const low = Math.max(wall.t / 2, ...others.filter((o) => o.at < was.at).map((o) => o.at + o.w / 2));
  const high = Math.min(
    wallLength(plan, wall) - wall.t / 2,
    ...others.filter((o) => o.at > was.at).map((o) => o.at - o.w / 2),
  );
  if (now.w > high - low + 0.01) return null;
  const at = tenth(clamp(now.at, low + now.w / 2, high - now.w / 2));
  return { ...plan, openings: plan.openings.map((o) => (o === was ? { ...now, at } : o)) };
}
const without = (plan: FloorPlanData, gone: string[]) =>
  settled(
    joined({
      ...plan,
      walls: plan.walls.filter((w) => !gone.includes(w.id)),
      openings: plan.openings.filter((o) => !gone.includes(o.wall)),
    }),
    plan,
  );
/** Takes a part away. A room loses its name and the walls that no other room has. */
export function dropPart(plan: FloorPlanData, part: FloorPart): FloorPlanData {
  if (part.kind === "wall") return without(plan, [part.id]);
  if (part.kind === "opening") return { ...plan, openings: plan.openings.filter((o) => o.id !== part.id) };
  if (part.kind === "line") return { ...plan, lines: plan.lines.filter((l) => l.id !== part.id) };
  const { rooms } = shapeOf(plan);
  const room = rooms.find((r) => r.key === part.id);
  if (!room) return plan;
  const kept = new Set(rooms.filter((r) => r !== room).flatMap((r) => r.key.split(",")));
  return without(
    { ...plan, rooms: plan.rooms.filter((t) => t !== room.tag) },
    room.key.split(",").filter((id) => !kept.has(id)),
  );
}
/** Moves a part by a step: walls sideways, openings along their wall, measurements away from what they measure. */
export function nudgePart(plan: FloorPlanData, part: FloorPart, x: number, y: number): FloorPlanData | null {
  const across = (a: Point, z: Point) => ((z.x - a.x) * y - (z.y - a.y) * x) / (far(a, z) || 1);
  if (part.kind === "wall") {
    const wall = plan.walls.find((w) => w.id === part.id);
    const ends = wall && endsOf(plan, wall);
    const by = ends ? across(...ends) : 0;
    return Math.abs(by) < 0.3 ? null : moveWall(plan, part.id, by);
  }
  if (part.kind === "opening") {
    const o = plan.openings.find((q) => q.id === part.id);
    const wall = plan.walls.find((w) => w.id === o?.wall);
    const ends = wall && endsOf(plan, wall);
    if (!o || !ends) return null;
    const [a, z] = ends;
    const by = ((z.x - a.x) * x + (z.y - a.y) * y) / far(a, z);
    return Math.abs(by) < 0.3 ? null : setOpening(plan, o.id, { at: o.at + by });
  }
  if (part.kind === "line") {
    const line = plan.lines.find((l) => l.id === part.id);
    if (!line) return null;
    const by = across({ x: line.x1, y: line.y1 }, { x: line.x2, y: line.y2 }) * 4;
    return by
      ? { ...plan, lines: plan.lines.map((l) => (l === line ? { ...l, off: l.off + by } : l)) }
      : null;
  }
  return null;
}
/** The whole width above the plan and the whole depth to the left of it. */
export function outside(plan: FloorPlanData): PlanMeasure[] {
  const box = around(plan.corners);
  const right = box.x + box.w;
  const low = box.y + box.h;
  const at = (x: number, y: number) => plan.corners.find((c) => c.x === x && c.y === y)?.id;
  const line = (id: string, x1: number, y1: number, x2: number, y2: number): PlanMeasure => {
    const a = at(x1, y1);
    const z = at(x2, y2);
    return { id, x1, y1, x2, y2, off: -48, ...(a && z && { a, z }) };
  };
  return [line("outside-width", box.x, box.y, right, box.y), line("outside-depth", box.x, low, box.x, box.y)];
}
