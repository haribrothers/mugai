import { useEffect, useMemo, useRef } from "react";
import {
  cooling,
  type Dot,
  type GraphItem,
  type GraphLink,
  type GraphProject,
  settle,
  webOf,
} from "#lib/graph";
import { type KindName, kindNames } from "#lib/types";
import { clamp, cn, reducedMotion } from "#lib/utils";
import { useWords } from "#lib/words";
import { Glyph } from "./glyph";

export interface KnowledgeGraphProps {
  items: GraphItem[];
  links: GraphLink[];
  projects: GraphProject[];
  /** "full" for a page: it moves and zooms, and names show where there is room. "mini" for a card: only the projects have names. */
  size: "mini" | "full";
  /** Shows only these kinds. Projects always show. Left out: everything. */
  types?: Set<KindName>;
  /** Shows only what was there at this time, in milliseconds. Move it to replay how the workspace grew. */
  until?: number;
  /** Lights up the items with these letters in their name. */
  query?: string;
  /** Lights up one item and what it touches, as the pointer does. For a list beside the graph. */
  focus?: string | null;
  /** Called with what the pointer is on, or null. */
  onFocus?: (id: string | null) => void;
  /** Called with an item or a project that is clicked. */
  onOpen?: (id: string) => void;
  /** What it says to a screen reader. */
  label?: string;
  className?: string;
}

/** What changes while it is drawn: how far a dot, its light and its name have faded in. */
interface Fade {
  show: number;
  glow: number;
  tell: boolean;
  say: number;
}
type Rect = [left: number, top: number, right: number, bottom: number];
/** A drawn icon as lines on its own 24 by 24 grid, or an emoji as text. */
type Mark = { lines: Path2D[]; color: string } | { text: string };

function readMarks(marks: HTMLElement | null) {
  const all = new Map<string, Mark>();
  for (const el of marks?.children ?? []) {
    const id = (el as HTMLElement).dataset.icon ?? "";
    const svg = el.querySelector("svg");
    if (!svg) {
      all.set(id, { text: el.textContent ?? "" });
      continue;
    }
    const lines = [...svg.children].map((shape) => {
      const n = (name: string) => Number(shape.getAttribute(name) ?? 0);
      const path = new Path2D(shape.tagName === "path" ? (shape.getAttribute("d") ?? "") : undefined);
      if (shape.tagName === "circle") path.arc(n("cx"), n("cy"), n("r"), 0, Math.PI * 2);
      if (shape.tagName === "ellipse") path.ellipse(n("cx"), n("cy"), n("rx"), n("ry"), 0, 0, Math.PI * 2);
      if (shape.tagName === "rect") path.roundRect(n("x"), n("y"), n("width"), n("height"), n("rx"));
      if (shape.tagName === "line") {
        path.moveTo(n("x1"), n("y1"));
        path.lineTo(n("x2"), n("y2"));
      }
      if (shape.tagName === "polyline" || shape.tagName === "polygon") {
        const at = (shape.getAttribute("points") ?? "").trim().split(/[\s,]+/);
        path.addPath(new Path2D(`M${at.join(" ")}${shape.tagName === "polygon" ? "Z" : ""}`));
      }
      return path;
    });
    all.set(id, { lines, color: getComputedStyle(svg).color });
  }
  return all;
}
function readInks(el: HTMLElement, ground: string) {
  const css = getComputedStyle(el);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    text: v("--foreground"),
    soft: v("--muted-foreground"),
    ground: v(ground),
    hot: v("--marigold"),
    font: v("--font-sans") || "sans-serif",
    kinds: Object.fromEntries(
      kindNames.map((k) => [k, v(k === "canvas" ? "--graph-canvas" : `--obj-${k}-ink`)]),
    ) as Record<KindName, string>,
  };
}
const short = (name: string) => (name.length > 30 ? `${name.slice(0, 28)}…` : name);

/** Everything in the workspace and how it is connected. It drifts slowly and lights up what the pointer is on. It can't be used with the keyboard, so put a list of the same items beside it and give the one in focus to `focus`. */
export function KnowledgeGraph({
  items,
  links,
  projects,
  size,
  types,
  until,
  query = "",
  focus = null,
  onFocus,
  onOpen,
  label,
  className,
}: KnowledgeGraphProps) {
  const words = useWords().canvas;
  const canvas = useRef<HTMLCanvasElement>(null);
  const marks = useRef<HTMLDivElement>(null);
  const live = useRef({ types, until, query: "", focus, onFocus, onOpen });
  live.current = { types, until, query: query.toLowerCase(), focus, onFocus, onOpen };
  const mini = size === "mini";
  const spread = mini ? 0.62 : 1;
  // New dots are only made when something in the web changed, not with every drawing of the page around it.
  const shape = JSON.stringify([items, links, projects]);
  const web = useMemo(() => {
    const [i, l, p] = JSON.parse(shape) as [GraphItem[], GraphLink[], GraphProject[]];
    return webOf(i, l, p, spread);
  }, [shape, spread]);
  /** Where dots were, so that a change in the web doesn't throw everything around. */
  const kept = useRef(new Map<string, { x: number; y: number }>());
  const wake = useRef(() => {});
  // biome-ignore lint/correctness/useExhaustiveDependencies: each of these asks for a new picture
  useEffect(() => wake.current(), [types, until, query, focus]);

  useEffect(() => {
    const el = canvas.current;
    const room = el?.parentElement;
    const pen = el?.getContext("2d");
    if (!el || !room || !pen) return;
    const { dots, ties, near } = web;
    const byId = new Map(dots.map((d) => [d.id, d]));
    const calm = reducedMotion();
    const icons = readMarks(marks.current);
    let ink = readInks(el, mini ? "--surface" : "--background");
    const fades = new Map<Dot, Fade>();
    const fade = (d: Dot) => fades.get(d) as Fade;
    for (const d of dots) {
      const was = kept.current.get(d.id);
      if (was) Object.assign(d, was);
      fades.set(d, { show: was || calm ? 1 : 0, glow: 0, tell: false, say: 0 });
    }
    let heat = 1;
    const step = () => {
      heat *= cooling;
      settle(web, spread, heat);
    };
    for (let i = kept.current.size ? 30 : 160; i > 0; i--) step();

    let w = 0;
    let h = 0;
    let frame = 0;
    let seen = true;
    let hover: Dot | null = null;
    let drag: Dot | null = null;
    let pan: { x: number; y: number } | null = null;
    let moved = false;
    const start = performance.now();
    let last = start;
    let told = Number.NEGATIVE_INFINITY;
    /** Where the drawing is, and where it goes. */
    const view = { x: 0, y: 0, k: 1 };
    const aim = { x: 0, y: 0, k: 1 };

    const fit = () => {
      if (!dots.length) return;
      const left = Math.min(...dots.map((d) => d.x)) - 20;
      const right = Math.max(...dots.map((d) => d.x)) + 20;
      const top = Math.min(...dots.map((d) => d.y)) - 20;
      const bottom = Math.max(...dots.map((d) => d.y)) + 26;
      const pad = mini ? 16 : 120;
      aim.k = clamp(Math.min((w - pad) / (right - left), (h - pad) / (bottom - top)), 0.3, 1.7);
      aim.x = (-(left + right) / 2) * aim.k;
      aim.y = (-(top + bottom) / 2) * aim.k;
    };
    const place = (d: Dot, t: number) => {
      const sway = calm ? 0 : mini ? 1.4 : 2.6;
      return {
        x: d.x + Math.sin(t / 2600 + d.phase) * sway,
        y: d.y + Math.cos(t / 3100 + d.phase * 1.3) * sway,
      };
    };
    const line = (color: string, width: number) => {
      pen.strokeStyle = color;
      pen.lineWidth = width;
    };
    const disc = (x: number, y: number, r: number) => {
      pen.beginPath();
      pen.arc(x, y, r, 0, Math.PI * 2);
    };
    const drawMark = (mark: Mark | undefined, x: number, y: number, r: number) => {
      if (!mark) return;
      if ("text" in mark) {
        pen.font = `${r * 1.05}px sans-serif`;
        pen.textAlign = "center";
        pen.textBaseline = "middle";
        pen.fillStyle = ink.text;
        pen.fillText(mark.text, x, y + 0.5);
        return;
      }
      const s = (r * 1.2) / 24;
      pen.save();
      pen.translate(x - 12 * s, y - 12 * s);
      pen.scale(s, s);
      line(mark.color, 2);
      pen.lineCap = "round";
      pen.lineJoin = "round";
      for (const path of mark.lines) pen.stroke(path);
      pen.restore();
    };
    const draw = (t: number) => {
      frame = 0;
      const { types: kinds, until: time, query: letters, focus: lit } = live.current;
      const passed = Math.min(50, t - last);
      last = t;
      if (heat > 0.012) step();
      for (const k of ["x", "y", "k"] as const) view[k] += (aim[k] - view[k]) * (calm ? 1 : 0.14);
      const hot = hover ?? byId.get(lit ?? "") ?? null;
      const touched = hot && near.get(hot.id);
      const matches = (d: Dot) => !!letters && d.name.toLowerCase().includes(letters);
      let busy = heat > 0.012 || Math.abs(aim.k - view.k) > 0.001;
      /** Moves a part of the way to 0 or 1. */
      const near01 = (now: number, to: number, time: number) => {
        if (Math.abs(to - now) > 0.01) busy = true;
        return calm ? to : now + (to - now) * Math.min(1, passed / time);
      };
      for (const d of dots) {
        const f = fade(d);
        const on =
          (d.kind === "project" || !kinds || kinds.has(d.kind)) && (time === undefined || d.born <= time);
        const waits = time === undefined && !calm && t - start < d.phase * 11 && f.show < 1;
        f.show = near01(f.show, on && !waits ? 1 : 0, 130);
        f.glow = near01(f.glow, hot && (d === hot || touched?.has(d.id)) ? 1 : 0, 90);
      }
      pen.clearRect(0, 0, w, h);
      pen.save();
      pen.translate(w / 2 + view.x, h / 2 + view.y);
      pen.scale(view.k, view.k);
      const spots = new Map(dots.map((d) => [d, place(d, t)]));
      const spot = (d: Dot) => spots.get(d) ?? d;

      for (const { a, b, weak } of ties) {
        const show = Math.min(fade(a).show, fade(b).show);
        if (show < 0.02) continue;
        const p = spot(a);
        const q = spot(b);
        const on = !!hot && (a === hot || b === hot);
        const bend = weak ? 0 : 0.12;
        const x = (p.x + q.x) / 2 + (q.y - p.y) * bend;
        const y = (p.y + q.y) / 2 - (q.x - p.x) * bend;
        pen.globalAlpha = show * (on ? 0.95 : hot ? 0.07 : weak ? 0.1 : 0.26);
        line(on ? ink.hot : ink.text, (on ? 1.6 : weak ? 0.8 : 1.1) / Math.sqrt(view.k));
        pen.beginPath();
        pen.moveTo(p.x, p.y);
        pen.quadraticCurveTo(x, y, q.x, q.y);
        pen.stroke();
        if (!on || calm) continue;
        // A spark runs from the lit item to each thing it touches.
        const way = (t / 1100 + a.phase * 0.13) % 1;
        const u = a === hot ? way : 1 - way;
        const at = (from: number, over: number, to: number) =>
          (1 - u) ** 2 * from + 2 * (1 - u) * u * over + u * u * to;
        pen.globalAlpha = Math.sin(way * Math.PI);
        pen.fillStyle = ink.hot;
        disc(at(p.x, x, q.x), at(p.y, y, q.y), 2.3);
        pen.fill();
      }

      const sizeOf = (d: Dot) => d.r * (0.4 + fade(d).show * 0.6) * (1 + fade(d).glow * 0.16);
      for (const d of dots) {
        const { show, glow } = fade(d);
        if (show < 0.02) continue;
        const { x, y } = spot(d);
        const r = sizeOf(d);
        const found = matches(d);
        const dim = (hot && glow < 0.5) || (letters && !found) ? 0.22 : 1;
        pen.globalAlpha = show * dim;
        if (d.kind === "project") {
          pen.fillStyle = ink.ground;
          line(glow > 0.4 ? ink.hot : ink.soft, 1.3);
          disc(x, y, r);
          pen.fill();
          pen.stroke();
          drawMark(icons.get(d.id), x, y, r);
          continue;
        }
        if (d === hot || found) {
          pen.fillStyle = ink.hot;
          pen.globalAlpha = show * 0.2;
          disc(x, y, r + 8);
          pen.fill();
          pen.globalAlpha = show * dim;
        }
        pen.fillStyle = d === hot ? ink.hot : ink.kinds[d.kind];
        // Kinds differ in shape as well as in colour: work is square, and secrets are diamonds.
        if (d.kind === "issue") {
          pen.beginPath();
          pen.roundRect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, 2);
        } else if (d.kind === "secret") {
          pen.beginPath();
          pen.moveTo(x, y - r * 1.2);
          pen.lineTo(x + r * 1.2, y);
          pen.lineTo(x, y + r * 1.2);
          pen.lineTo(x - r * 1.2, y);
          pen.closePath();
        } else disc(x, y, r);
        pen.fill();
      }

      // Names: the most connected first, and only where there is room. What is lit always gets its name.
      const must = (d: Dot) => d === hot || fade(d).glow > 0.3 || d.kind === "project" || matches(d);
      const face = (d: Dot) => {
        const px = (d.kind === "project" ? 12.5 : 11.5) / Math.max(0.75, view.k);
        pen.font = `${d.kind === "project" || d === hot ? 600 : 500} ${px}px ${ink.font}`;
        return px;
      };
      if (t - told > 260) {
        told = t;
        const taken = dots
          .filter((d) => fade(d).show > 0.3)
          .map((d): Rect => {
            const { x, y } = spot(d);
            return [x - d.r, y - d.r, x + d.r, y + d.r];
          });
        const rank = (d: Dot) => (must(d) ? 100 : 0) + d.r + (fade(d).say > 0.5 ? 1.5 : 0);
        for (const d of [...dots].sort((a, b) => rank(b) - rank(a))) {
          const { x, y } = spot(d);
          const px = face(d);
          const half = pen.measureText(short(d.name)).width / 2 + 3;
          const box: Rect = [x - half, y + d.r + 3, x + half, y + d.r + 5 + px];
          const wanted = !mini || d.kind === "project" || d === hot;
          const free = !taken.some((o) => o[0] < box[2] && o[2] > box[0] && o[1] < box[3] && o[3] > box[1]);
          fade(d).tell = wanted && (must(d) || free);
          if (fade(d).tell) taken.push(box);
        }
      }
      pen.textAlign = "center";
      pen.textBaseline = "top";
      pen.lineJoin = "round";
      line(ink.ground, 3.5 / view.k);
      for (const d of dots) {
        const f = fade(d);
        f.say = near01(f.say, f.tell ? 1 : 0, 110);
        if (f.say < 0.03 || f.show < 0.02) continue;
        const { x, y } = spot(d);
        const up = must(d);
        pen.globalAlpha = f.show * f.say * ((hot && f.glow < 0.5) || (letters && !up) ? 0.22 : 1);
        face(d);
        const under = y + sizeOf(d) + 4;
        pen.strokeText(short(d.name), x, under);
        pen.fillStyle = up ? ink.text : ink.soft;
        pen.fillText(short(d.name), x, under);
      }
      pen.restore();
      pen.globalAlpha = 1;
      if (!calm || busy) ask();
    };
    const ask = () => {
      if (!frame && seen && !document.hidden) frame = requestAnimationFrame(draw);
    };
    wake.current = ask;

    const resize = () => {
      const sharp = Math.min(2, devicePixelRatio);
      w = room.clientWidth;
      h = room.clientHeight;
      el.width = w * sharp;
      el.height = h * sharp;
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      pen.setTransform(sharp, 0, 0, sharp, 0, 0);
      fit();
      Object.assign(view, aim);
      ask();
    };
    const under = (e: MouseEvent) => {
      const box = el.getBoundingClientRect();
      return {
        x: (e.clientX - box.left - w / 2 - view.x) / view.k,
        y: (e.clientY - box.top - h / 2 - view.y) / view.k,
      };
    };
    const find = (e: MouseEvent) => {
      const at = under(e);
      const gap = (d: Dot) => Math.hypot(d.x - at.x, d.y - at.y) - d.r;
      const [best] = dots.filter((d) => fade(d).show >= 0.5).sort((a, b) => gap(a) - gap(b));
      return best && gap(best) < 11 / view.k ? best : null;
    };
    const cursor = () => {
      el.style.cursor = pan ? "grabbing" : hover ? "pointer" : mini ? "" : "grab";
    };
    const move = (e: PointerEvent) => {
      if (drag) {
        moved = true;
        Object.assign(drag, under(e), { held: true });
        heat = Math.max(heat, 0.3);
      } else if (pan) {
        moved = true;
        aim.x += e.clientX - pan.x;
        aim.y += e.clientY - pan.y;
        view.x = aim.x;
        view.y = aim.y;
        pan = { x: e.clientX, y: e.clientY };
      } else {
        const found = find(e);
        if (found === hover) return;
        hover = found;
        cursor();
        live.current.onFocus?.(found?.id ?? null);
      }
      ask();
    };
    const down = (e: PointerEvent) => {
      moved = false;
      drag = find(e);
      if (!drag && !mini) pan = { x: e.clientX, y: e.clientY };
      if (drag || pan) el.setPointerCapture(e.pointerId);
      cursor();
    };
    const up = () => {
      if (drag && !moved) live.current.onOpen?.(drag.id);
      if (drag) drag.held = false;
      drag = null;
      pan = null;
      cursor();
    };
    const leave = () => {
      hover = null;
      live.current.onFocus?.(null);
      ask();
    };
    const wheel = (e: WheelEvent) => {
      if (mini) return;
      e.preventDefault();
      const box = el.getBoundingClientRect();
      const x = e.clientX - box.left - w / 2;
      const y = e.clientY - box.top - h / 2;
      const k = clamp(aim.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), 0.25, 4);
      aim.x = x - (x - aim.x) * (k / aim.k);
      aim.y = y - (y - aim.y) * (k / aim.k);
      aim.k = k;
      ask();
    };
    const off = new AbortController();
    const on = { signal: off.signal };
    el.addEventListener("pointermove", move, on);
    el.addEventListener("pointerdown", down, on);
    el.addEventListener("pointerup", up, on);
    el.addEventListener("pointercancel", up, on);
    el.addEventListener("pointerleave", leave, on);
    el.addEventListener("wheel", wheel, { ...on, passive: false });
    document.addEventListener("visibilitychange", ask, on);
    const sizes = new ResizeObserver(resize);
    sizes.observe(room);
    const views = new IntersectionObserver(([entry]) => {
      seen = !!entry?.isIntersecting;
      ask();
    });
    views.observe(el);
    // The colours are read from the page, so they are read again when its theme changes.
    const looks = new MutationObserver(() => {
      ink = readInks(el, mini ? "--surface" : "--background");
      ask();
    });
    looks.observe(document.documentElement, { attributes: true });
    document.fonts?.ready.then(ask);
    resize();
    return () => {
      for (const d of dots) kept.current.set(d.id, { x: d.x, y: d.y });
      cancelAnimationFrame(frame);
      wake.current = () => {};
      off.abort();
      sizes.disconnect();
      views.disconnect();
      looks.disconnect();
    };
  }, [web, mini, spread]);

  return (
    <>
      <canvas
        ref={canvas}
        role="img"
        aria-label={label ?? words.graph}
        className={cn("block", !mini && "touch-none", className)}
      />
      <div ref={marks} hidden>
        {projects.map((p) => (
          <span key={p.id} data-icon={p.id}>
            <Glyph icon={p.icon} />
          </span>
        ))}
      </div>
    </>
  );
}
