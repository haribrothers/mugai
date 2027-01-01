import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import type { Cover } from "#lib/types";
import { clamp, cn, reducedMotion } from "#lib/utils";
import { useWords } from "#lib/words";
import { DawnGlow } from "#ui/dawn-glow";
import { type Palette, paletteOf } from "./palettes";

const W = 1200;
const H = 300;
const LAYERS = 5;

/** The same numbers in the same order for one seed. */
function numbersFrom(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function grow(seed: number) {
  const r = numbersFrom(seed);
  for (let i = 0; i < 4; i++) r();
  const paths = Array.from({ length: LAYERS }, (_, i) => {
    const t = i / (LAYERS - 1);
    const base = H * (0.46 + t * 0.4);
    const height = H * (0.17 - t * 0.075);
    const [a, b, c] = [r() * 6.3, r() * 6.3, r() * 6.3];
    const [f, g, k] = [0.8 + r() * 0.9, 2.1 + r() * 1.6, 5 + r() * 3];
    const wave = (x: number, times: number, from: number) => Math.sin((x / W) * 6.28 * times + from);
    const y = (x: number) =>
      base - height * (0.62 * wave(x, f, a) + 0.3 * wave(x, g, b) + 0.08 * wave(x, k, c));
    let d = `M0 ${y(0).toFixed(1)}`;
    for (let x = 0; x < W; x += 60)
      d += `Q${x + 30} ${(2 * y(x + 30) - (y(x) + y(x + 60)) / 2).toFixed(1)} ${x + 60} ${y(x + 60).toFixed(1)}`;
    return `${d}V${H}H0Z`;
  });
  return { paths, sun: [W * (0.24 + r() * 0.52), H * (0.27 + r() * 0.1)] as const };
}

/** Layers of hills under a low sun, grown from a number: the same number always gives the same place. */
function Hills({ seed = 1, p }: { seed?: number; p: Palette }) {
  const id = useId().replace(/\W/g, "");
  const { paths, sun } = useMemo(() => grow(seed), [seed]);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 size-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.high} />
          <stop offset="0.72" stopColor={p.low} />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor={p.sun} stopOpacity="0.75" />
          <stop offset="1" stopColor={p.sun} stopOpacity="0" />
        </radialGradient>
        {paths.map((path, i) => {
          const t = i / (LAYERS - 1);
          const color = `color-mix(in oklab, ${p.near} ${Math.round(t * 100)}%, ${p.far})`;
          return (
            <linearGradient key={path} id={`${id}${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} />
              <stop offset="1" stopColor={`color-mix(in oklab, ${color} ${62 + t * 38}%, ${p.low})`} />
            </linearGradient>
          );
        })}
      </defs>
      <rect width={W} height={H} fill={`url(#${id}k)`} />
      <circle cx={sun[0]} cy={sun[1]} r={120} fill={`url(#${id}g)`} />
      <circle cx={sun[0]} cy={sun[1]} r={25} fill={p.sun} />
      {paths.map((path, i) => (
        <path key={path} d={path} fill={`url(#${id}${i})`} />
      ))}
    </svg>
  );
}

/** Small lights that wander and breathe. They rest when they are out of sight, or when motion is turned down. */
function Fireflies({ p }: { p: Palette }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    const g = el?.getContext("2d");
    if (!el || !g) return;
    const lights = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random(),
      turn: Math.random() * 6.3,
      speed: 0.25 + Math.random() * 0.75,
      r: 1 + Math.random() * 1.9,
      breath: Math.random() * 6.3,
    }));
    let frame = 0;
    let seen = true;
    let last = 0;
    let w = 0;
    let h = 0;
    const fit = () => {
      const d = Math.min(2, devicePixelRatio || 1);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = w * d;
      el.height = h * d;
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    const dot = (x: number, y: number, r: number) => {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    };
    const paint = (t: number) => {
      g.clearRect(0, 0, w, h);
      for (const f of lights) {
        const x = f.x * w;
        const y = f.y * h;
        const on = 0.28 + 0.72 * Math.max(0, Math.sin((t / 1500) * f.speed + f.breath));
        const halo = g.createRadialGradient(x, y, 0, x, y, f.r * 9);
        const alpha = Math.round(on * 110)
          .toString(16)
          .padStart(2, "0");
        halo.addColorStop(0, `${p.glow}${alpha}`);
        halo.addColorStop(1, `${p.glow}00`);
        g.fillStyle = halo;
        dot(x, y, f.r * 9);
        g.globalAlpha = on;
        g.fillStyle = p.glow;
        dot(x, y, f.r);
        g.globalAlpha = 1;
      }
    };
    const step = (t: number) => {
      frame = requestAnimationFrame(step);
      if (!seen || document.hidden || t - last < 32) return;
      const passed = Math.min(64, t - last);
      last = t;
      for (const f of lights) {
        f.turn += (Math.random() - 0.5) * 0.22;
        f.x = (f.x + (Math.cos(f.turn) * f.speed * passed) / 90000 + 1) % 1;
        f.y = clamp(f.y + (Math.sin(f.turn) * f.speed * passed) / 42000, 0.06, 0.94);
        if (f.y <= 0.06 || f.y >= 0.94) f.turn = -f.turn;
      }
      paint(t);
    };
    const size = new ResizeObserver(() => {
      fit();
      paint(performance.now());
    });
    const sight = new IntersectionObserver(([entry]) => {
      seen = !!entry?.isIntersecting;
    });
    size.observe(el);
    sight.observe(el);
    fit();
    paint(600);
    if (!reducedMotion()) frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      sight.disconnect();
    };
  }, [p]);
  return (
    <>
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(120% 140% at 78% 110%, color-mix(in oklab, ${p.ground} 62%, ${p.glow}) 0%, ${p.ground} 46%, color-mix(in oklab, ${p.ground} 72%, #04100b) 100%)`,
        }}
      />
      <div className="absolute inset-0" aria-hidden="true">
        <canvas ref={ref} className="size-full" />
      </div>
    </>
  );
}

/** Wide washes of colour that slide past each other. */
function Drift({ p, live }: { p: Palette; live: boolean }) {
  const washes = [
    { color: p.far, left: "-12%", top: "-30%", seconds: 34, way: "a", opacity: 0.85 },
    { color: p.sun, left: "44%", top: "-44%", seconds: 46, way: "b", opacity: 0.85 },
    { color: p.glow, left: "18%", top: "22%", seconds: 40, way: "a", opacity: 0.85 },
    { color: p.near, left: "66%", top: "34%", seconds: 52, way: "b", opacity: 0.5 },
  ];
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: p.high }} aria-hidden="true">
      {washes.map(({ color, left, top, seconds, way, opacity }) => (
        <span
          key={seconds}
          className="absolute aspect-square w-[58%] rounded-full"
          style={{
            left,
            top,
            opacity,
            background: `radial-gradient(closest-side, ${color}, transparent)`,
            animation: live ? `mg-drift-${way} ${seconds}s ease-in-out infinite alternate` : undefined,
          }}
        />
      ))}
    </div>
  );
}

/** A picture that isn't there keeps its place, and says why. */
function Picture({ cover, missing }: { cover: Cover; missing?: CoverArtProps["missing"] }) {
  const words = useWords().cover;
  const [broken, setBroken] = useState("");
  const why = missing ? words[missing] : broken === cover.value ? words.broken : null;
  if (why)
    return (
      <span className="absolute inset-0 grid size-full place-items-center px-4 text-center text-ui text-muted-foreground">
        {why}
      </span>
    );
  return (
    <img
      src={cover.value}
      alt=""
      draggable={false}
      onError={() => setBroken(cover.value)}
      className="absolute inset-0 size-full object-cover"
      style={{ objectPosition: `50% ${cover.y ?? 50}%` }}
    />
  );
}

export interface CoverArtProps {
  /** The kind, its palette or picture, and for places the number they grow from. */
  cover: Cover;
  /** Whether a moving kind moves. Off for small pictures. On when left out. */
  live?: boolean;
  /** The picture isn't here yet: it is on its way, or there is no connection to get it. */
  missing?: "later" | "offline";
  /** Sets the height, and corners where it needs them. */
  className?: string;
}
/** The wide picture at the top of a page, a project or Home. It says nothing to a screen reader. */
export function CoverArt({ cover, live = true, missing, className }: CoverArtProps) {
  const p = paletteOf(cover.value);
  const fill = "absolute inset-0 size-full";
  const art: Record<Cover["kind"], () => ReactNode> = {
    color: () => null,
    image: () => <Picture cover={cover} missing={missing} />,
    hills: () => <Hills seed={cover.seed} p={p} />,
    gradient: () => (
      <div
        className={fill}
        style={{ background: `linear-gradient(100deg, ${p.far}, ${p.high} 48%, ${p.low})` }}
      />
    ),
    fireflies: () =>
      live ? (
        <Fireflies p={p} />
      ) : (
        <div
          className={fill}
          style={{
            background: `radial-gradient(120% 140% at 78% 110%, color-mix(in oklab, ${p.ground} 62%, ${p.glow}), ${p.ground} 50%)`,
          }}
        />
      ),
    drift: () => <Drift p={p} live={live} />,
    dawn: () =>
      live ? (
        <DawnGlow
          className={fill}
          color1={p.glow}
          color2={p.far}
          color3={p.glow}
          color4={p.far}
          color5="transparent"
          speed={0.5}
        />
      ) : (
        <div
          className={fill}
          style={{
            background: `radial-gradient(90% 120% at 50% 0%, color-mix(in oklab, ${p.glow} 55%, ${p.ground}), ${p.ground})`,
          }}
        />
      ),
  };
  return (
    <div className={cn("relative overflow-hidden", className)} data-cover={cover.kind}>
      <div className={fill} style={{ background: cover.kind === "image" ? "var(--muted)" : p.ground }} />
      {art[cover.kind]()}
    </div>
  );
}
