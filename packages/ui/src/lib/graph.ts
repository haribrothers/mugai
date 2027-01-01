import type { KindName } from "#lib/types";

export interface GraphItem {
  id: string;
  name: string;
  kind: KindName;
  /** The id of the project it belongs to. */
  project?: string;
  /** When it was made, in milliseconds. */
  born?: number;
}
export interface GraphProject {
  id: string;
  name: string;
  /** An emoji, or "i:<name>:<colour>". */
  icon: string;
}
/** Two items of which one mentions, holds or links to the other. */
export type GraphLink = [string, string];

export interface Dot {
  id: string;
  name: string;
  kind: KindName | "project";
  icon?: string;
  /** Its radius: more connections make it larger. */
  r: number;
  born: number;
  /** Lets every dot sway and appear at its own time. */
  phase: number;
  /** The place around which its project gathers. */
  home: { x: number; y: number };
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Somebody holds it. */
  held?: boolean;
}
export interface Tie {
  a: Dot;
  b: Dot;
  /** It belongs to that project. */
  weak: boolean;
}
export interface Web {
  dots: Dot[];
  ties: Tie[];
  near: Map<string, Set<string>>;
}

/** Makes the dots and lines, each at a first place beside its project. `spread` is 1 on a page and less on a card. */
export function webOf(items: GraphItem[], links: GraphLink[], projects: GraphProject[], spread: number): Web {
  const degree = new Map<string, number>();
  for (const id of links.flat()) degree.set(id, (degree.get(id) ?? 0) + 1);
  const place = new Map(projects.map((p, i) => [p.id, i]));
  const homeOf = (project?: string) => {
    const i = place.get(project ?? "");
    if (i === undefined) return { x: 0, y: 0 };
    const turn = (i / projects.length) * Math.PI * 2 + 0.5;
    return { x: Math.cos(turn) * 223 * spread, y: Math.sin(turn) * 120 * spread };
  };
  const dot = (
    known: Pick<Dot, "id" | "name" | "kind" | "icon" | "r" | "born" | "phase">,
    project?: string,
  ): Dot => {
    const home = homeOf(project);
    const x = home.x + Math.cos(known.phase * 3) * 60;
    const y = home.y + Math.sin(known.phase * 3) * 60;
    return { ...known, home, x, y, vx: 0, vy: 0 };
  };
  const dots = items.map((item, n) => {
    const r = (item.kind === "issue" ? 3.4 : 4.6) + Math.min(7, (degree.get(item.id) ?? 0) * 0.95);
    const { id, name, kind, born = 0 } = item;
    return dot({ id, name, kind, r, born, phase: n * 1.7 }, item.project);
  });
  const byId = new Map(dots.map((d) => [d.id, d]));
  const ties = links.flatMap(([from, to]): Tie[] => {
    const a = byId.get(from);
    const b = byId.get(to);
    return a && b ? [{ a, b, weak: false }] : [];
  });
  for (const { id, name, icon } of projects) {
    const own = items.filter((item) => item.project === id);
    const born = own.length ? Math.min(...own.map((item) => item.born ?? 0)) : 0;
    const a = dot({ id, name, icon, kind: "project", r: 13, born, phase: id.length }, id);
    dots.push(a);
    for (const item of own) {
      const b = byId.get(item.id);
      if (b) ties.push({ a, b, weak: true });
    }
  }
  const near = new Map(dots.map((d) => [d.id, new Set<string>()]));
  for (const { a, b } of ties) {
    near.get(a.id)?.add(b.id);
    near.get(b.id)?.add(a.id);
  }
  return { dots, ties, near };
}

const reach = 320 * 320;
/** One step towards a calm drawing. Lines pull, dots push each other away, and each project keeps its things around it. `heat` goes from 1 to 0. */
export function settle({ dots, ties, near }: Web, spread: number, heat: number) {
  const count = (d: Dot) => near.get(d.id)?.size ?? 1;
  for (const { a, b, weak } of ties) {
    const x = b.x + b.vx - a.x - a.vx || 1e-6;
    const y = b.y + b.vy - a.y - a.vy || 1e-6;
    const long = Math.hypot(x, y);
    const pull = ((long - (weak ? 62 : 48) * spread) / long) * heat * (weak ? 0.16 : 0.32);
    // The one with fewer connections moves more.
    const share = count(a) / (count(a) + count(b));
    b.vx -= x * pull * share;
    b.vy -= y * pull * share;
    a.vx += x * pull * (1 - share);
    a.vy += y * pull * (1 - share);
  }
  for (const d of dots)
    for (const o of dots) {
      if (o === d) continue;
      const x = o.x - d.x || 1e-6;
      const y = o.y - d.y || 1e-6;
      const far = x * x + y * y;
      if (far >= reach) continue;
      const push = ((o.kind === "project" ? -340 : -92) * spread * heat) / (far < 1 ? Math.sqrt(far) : far);
      d.vx += x * push;
      d.vy += y * push;
    }
  for (const d of dots) {
    const project = d.kind === "project";
    d.vx += (d.home.x - d.x) * (project ? 0.16 : 0.045) * heat;
    d.vy += (d.home.y - d.y) * (project ? 0.2 : 0.07) * heat;
  }
  const room = spread < 1 ? 3 : 7;
  dots.forEach((d, i) => {
    for (const o of dots.slice(i + 1)) {
      const x = d.x + d.vx - o.x - o.vx || 1e-6;
      const y = d.y + d.vy - o.y - o.vy || 1e-6;
      const far = Math.hypot(x, y);
      const least = d.r + o.r + room * 2;
      if (far >= least) continue;
      const push = (least - far) / far;
      const share = (o.r + room) ** 2 / ((d.r + room) ** 2 + (o.r + room) ** 2);
      d.vx += x * push * share;
      d.vy += y * push * share;
      o.vx -= x * push * (1 - share);
      o.vy -= y * push * (1 - share);
    }
  });
  for (const d of dots) {
    d.vx = d.held ? 0 : d.vx * 0.6;
    d.vy = d.held ? 0 : d.vy * 0.6;
    d.x += d.vx;
    d.y += d.vy;
  }
}
/** How much of the heat is left after a step. */
export const cooling = 0.001 ** (1 / 300);
