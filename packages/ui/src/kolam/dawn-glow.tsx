import { useReducedMotion } from "@kolamui/motion";
import {
  type ComponentProps,
  type CSSProperties,
  type Ref,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { tv } from "#lib/tv";
import { type QuietProps, useBackground, useQuietMask } from "#lib/background";

/**
 * True when an effect should show its still frame: with reduced motion from the system or a
 * `MotionConfig`, or with data-reduced-motion="always" on an ancestor ("never" ignores the system
 * setting, and "always" wins).
 */
const useStill = (element: RefObject<HTMLElement | null>): boolean => {
  const reduced = useReducedMotion();
  const [marked, setMarked] = useState<boolean | undefined>(undefined);
  // Checked after every render, so a MotionConfig around it that changes is followed.
  useEffect(() => {
    const node = element.current;
    if (node?.closest('[data-reduced-motion="always"]')) setMarked(true);
    else if (node?.closest('[data-reduced-motion="never"]')) setMarked(false);
    else setMarked(undefined);
  });
  return marked ?? reduced;
};

/**
 * True while the element is on screen in a visible tab: at least `amount` of it showing (0 is any
 * part). Effects stop while it is false, so nothing moves off screen or in a hidden tab.
 */
const useOnScreen = (element: RefObject<HTMLElement | null>, amount = 0): boolean => {
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const node = element.current;
    if (!node || typeof IntersectionObserver !== "function") return;
    let seen = false;
    const update = () => setOnScreen(seen && document.visibilityState === "visible");
    const observer = new IntersectionObserver(
      ([entry]) => {
        seen = Boolean(entry?.isIntersecting && entry.intersectionRatio >= amount);
        update();
      },
      { threshold: amount },
    );
    observer.observe(node);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [element, amount]);
  return onScreen;
};

/**
 * An effect's props over its preset's: a prop that is set wins, and one left undefined takes the
 * preset's value. `preset` itself is taken out, so it never reaches the element.
 */
const withPreset = <P extends { preset?: string }>(
  { preset, ...props }: P,
  presets: Readonly<Record<string, Partial<P>>>,
): Omit<P, "preset"> => ({
  ...(preset === undefined ? undefined : presets[preset]),
  ...(Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined)) as Omit<
    P,
    "preset"
  >),
});

/**
 * Parts an effect's settings from the props that belong on its element. Each setting left open
 * takes its default, and each number is kept within its limits: 0 to 1 unless `limits` says.
 */
const splitLook = <L extends object, P extends object>(
  props: P,
  defaults: L,
  limits: Readonly<Record<string, readonly [number, number]>>,
): { look: L; others: Omit<P, keyof L> } => {
  const look: Record<string, unknown> = { ...(defaults as object) };
  const others: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(props)) {
    if (!(name in defaults)) others[name] = value;
    else if (typeof value === "number") {
      const [least, most] = limits[name] ?? [0, 1];
      look[name] = Math.min(most, Math.max(least, value));
    } else if (value !== undefined) look[name] = value;
  }
  return { look: look as L, others: others as Omit<P, keyof L> };
};

/** A ref callback that points the effect's own ref and the one it was given at the same element. */
const shareRef =
  <T extends HTMLElement>(own: RefObject<T | null>, ref: Ref<T> | undefined) =>
  (node: T | null) => {
    own.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

/** The theme colour tokens an effect's colour props take. */
const colorTokens = [
  "accent",
  "foreground",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
] as const;

/** A theme colour token name, such as `accent` or `chart-1`. */
export type ColorToken = (typeof colorTokens)[number];

/** The quiet colours some effects take too, for what rests in the background. */
const neutralTokens = [
  // Text and lines first, then a fill.
  "faint-foreground",
  "muted-foreground",
  "border",
  "accent-subtle",
] as const;

/** Any CSS colour, such as `"#c2410c"`, for a colour the theme doesn't have. */
export type CssColor = string & Record<never, never>;

/**
 * The CSS value of a colour prop: `var(--accent)` for a theme colour token, and any other CSS
 * colour as it is. A chart colour the theme doesn't set falls back to the accent.
 */
const tokenColor = (color: ColorToken | CssColor): string => {
  if (/^chart-[1-5]$/.test(color)) return `var(--${color}, var(--accent))`;
  return ([...colorTokens, ...neutralTokens] as string[]).includes(color)
    ? `var(--${color})`
    : color;
};

/**
 * The sky of slanted bands moves one box width, times its scale, in a cycle, which is also how far
 * apart its colours and bands repeat, so a cycle ends where it began. The colours and the bands pass
 * each other, so no two moments of a cycle look alike.
 */
export const glowKeyframes = [
  "@keyframes kolam-glow-bands{from{transform:translateX(calc(-100cqw*var(--k-scale)))}to{transform:translateX(0)}}",
  "@keyframes kolam-glow-colours{from{transform:translateX(calc(100cqw*var(--k-scale)))}to{transform:translateX(calc(-100cqw*var(--k-scale)))}}",
].join("");

/** The strongest the slanted bands get; "soft" halves it. */
export const glowStrength = { normal: 0.7, soft: 0.35 } as const;

/** How much of the colour shows between two bands: light spills into the gap. */
export const glowGap = (glow: number): number => 0.05 + glow * 0.5;

/** How the light fades with its distance from where it comes from. */
export const glowFade = [
  [0, 1],
  [0.35, 0.75],
  [0.7, 0.25],
  [1, 0],
] as const;

/** How far round the sky starts, 0 to 1, for a seed. */
export const glowStart = (seed: number): number => ((((seed - 108) * 0.618) % 1) + 1) % 1;

const moving = [
  "absolute inset-y-0 w-[calc(200cqw+100cqw*var(--k-scale))]",
  "[animation-duration:calc(var(--duration-ambient)/var(--k-speed))] [animation-timing-function:linear] [animation-iteration-count:infinite]",
  "group-data-paused/glow:[animation-play-state:paused]",
  "group-data-still/glow:animate-none motion-reduce:animate-none",
];

export const dawnGlowStyles = tv({
  slots: {
    root: "group/glow relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
    light: "absolute inset-0 [container-type:size]",
    bands: [...moving, "-left-[100cqw] [animation-name:kolam-glow-bands]"],
    colours: [...moving, "left-0 [animation-name:kolam-glow-colours]"],
    grain: "absolute inset-0 mix-blend-overlay",
  },
});

export interface DawnGlowProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "first-light"
   */
  preset?:
    | "first-light"
    | "kumkum-veil"
    | "temple-dusk"
    | "comet-thread"
    | "river-of-gold"
    | "monsoon-wave"
    | "morning-bands"
    | "misty-morning"
    | "evening-tide";
  /**
   * A curtain of blended light, one glowing band across the box, or slow slanted bands.
   * @default "curtain"
   */
  shape?: "curtain" | "wave" | "bands";
  /**
   * How finely it is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * How large everything in it is.
   * @default 1
   */
  scale?: number;
  /**
   * The edge the light comes from.
   * @default "top"
   */
  origin?: "top" | "bottom";
  /**
   * How far into the box the curtain reaches.
   * @default 0.5
   */
  height?: number;
  /**
   * How far down the box the band is.
   * @default 0.5
   */
  position?: number;
  /**
   * How far the edge or the band rises and falls.
   * @default 0.5
   */
  waveHeight?: number;
  /**
   * How slowly the lower edge fades out.
   * @default 0.5
   */
  softness?: number;
  /**
   * How many curtains hang one behind the other.
   * @default 1
   */
  layers?: number;
  /**
   * Small ripples along the band.
   * @default 0.3
   */
  ripple?: number;
  /**
   * How uneven the band is.
   * @default 0.3
   */
  detail?: number;
  /**
   * How far the band's light reaches above and below it.
   * @default 0.4
   */
  spread?: number;
  /**
   * How far the band leans, in degrees.
   * @default 0
   */
  tilt?: number;
  /**
   * How far the band's colours part from each other.
   * @default 0.2
   */
  layerOffset?: number;
  /**
   * How the slanted bands lean, in degrees: 90 is upright.
   * @default 100
   */
  angle?: number;
  /**
   * How many bands cross the box.
   * @default 3
   */
  bands?: number;
  /**
   * Its first colour: a theme colour, or any CSS colour.
   * @default "chart-2"
   */
  color1?: ColorToken | CssColor;
  /**
   * The second colour, or `transparent` for none.
   * @default "chart-3"
   */
  color2?: "transparent" | ColorToken | CssColor;
  /**
   * The third colour, or `transparent` for none.
   * @default "chart-5"
   */
  color3?: "transparent" | ColorToken | CssColor;
  /**
   * The fourth colour, or `transparent` for none.
   * @default "chart-1"
   */
  color4?: "transparent" | ColorToken | CssColor;
  /**
   * The fifth colour, or `transparent` for none.
   * @default "chart-4"
   */
  color5?: "transparent" | ColorToken | CssColor;
  /**
   * How much of the whole rainbow runs along the band.
   * @default 0
   */
  rainbow?: number;
  /**
   * How strong the slanted bands are. "soft" is half of "normal".
   * @default "normal"
   */
  intensity?: "normal" | "soft";
  /**
   * How bright it is.
   * @default 1
   */
  brightness?: number;
  /**
   * How far light spills from the bright parts.
   * @default 0.3
   */
  glow?: number;
  /**
   * A fine grain over it.
   * @default 0.15
   */
  grain?: number;
  /**
   * How far it fades out toward the edges of the box.
   * @default 0
   */
  edgeFade?: number;
  /**
   * How solid it is.
   * @default 1
   */
  opacity?: number;
  /**
   * How fast it moves. 0 stops it.
   * @default 1
   */
  speed?: number;
  /**
   * How fast the colours move along the band.
   * @default 0.5
   */
  colorSpeed?: number;
  /** Where its movement is, 0 to 1, for an app that drives it, such as with the scroll position. Left out, it moves by itself. Only the curtain uses it. */
  progress?: number;
  /**
   * It answers the pointer.
   * @default true
   */
  followPointer?: boolean;
  /**
   * How strongly it answers the pointer.
   * @default 1
   */
  pointerPull?: number;
  /**
   * A click or a tap sends a movement through it.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * It comes in when it first shows, rather than being there.
   * @default true
   */
  entrance?: boolean;
  /**
   * Picks the arrangement. The same seed always gives the same one.
   * @default 108
   */
  seed?: number;
  /**
   * Holds it where it is.
   * @default false
   */
  paused?: boolean;
  /** How far the light is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the light takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type DawnGlowLook = Required<
  Omit<
    DawnGlowProps,
    | Exclude<keyof ComponentProps<"div">, "color">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
    | "progress"
  >
> &
  Pick<DawnGlowProps, "progress">;

/** What each prop is when neither it nor the preset sets it. */
export const dawnGlowDefaults: DawnGlowLook = {
  shape: "curtain",
  quality: "medium",
  scale: 1,
  origin: "top",
  height: 0.5,
  position: 0.5,
  waveHeight: 0.5,
  softness: 0.5,
  layers: 1,
  ripple: 0.3,
  detail: 0.3,
  spread: 0.4,
  tilt: 0,
  layerOffset: 0.2,
  angle: 100,
  bands: 3,
  color1: "chart-2",
  color2: "chart-3",
  color3: "chart-5",
  color4: "chart-1",
  color5: "chart-4",
  rainbow: 0,
  intensity: "normal",
  brightness: 1,
  glow: 0.3,
  grain: 0.15,
  edgeFade: 0,
  opacity: 1,
  speed: 1,
  colorSpeed: 0.5,
  followPointer: true,
  pointerPull: 1,
  clickEffect: true,
  entrance: true,
  seed: 108,
};

/** The colours in use, as CSS values. */
export const dawnGlowColors = (look: DawnGlowLook): string[] =>
  [look.color1, look.color2, look.color3, look.color4, look.color5]
    .filter((color) => color !== "transparent")
    .map(tokenColor);

/** A still version of the curtain and the wave in their own colours, as CSS gradients. */
export const dawnGlowStill = (look: DawnGlowLook): CSSProperties => {
  const colors = dawnGlowColors(look);
  const across = colors
    .map((color, index) => `${color} ${(index / Math.max(1, colors.length - 1)) * 100}%`)
    .join(", ");
  const colours = `linear-gradient(90deg, ${across}${colors.length > 1 ? "" : `, ${colors[0]}`})`;
  const at = look.position * 100;
  const far = 4 + look.spread * 14;
  const reach = look.height * 120;
  return {
    opacity: look.opacity,
    ...(look.shape === "wave"
      ? {
          backgroundImage: `radial-gradient(ellipse 24% 2.4% at 30% ${at}%, white, transparent), radial-gradient(ellipse 18% 2% at 76% ${at}%, white, transparent), ${colours}`,
          maskImage: `linear-gradient(transparent ${at - far}%, black ${at}%, transparent ${at + far}%)`,
        }
      : {
          backgroundImage: colours,
          maskImage: `radial-gradient(ellipse 95% ${reach}% at 40% ${look.origin === "top" ? 0 : 100}%, black 55%, transparent)`,
        }),
  };
};

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const dawnGlowPresets = {
  "first-light": {},
  "kumkum-veil": {
    color1: "chart-5",
    color2: "accent",
    color3: "chart-5",
    color4: "chart-3",
    color5: "transparent",
    layers: 3,
    height: 0.35,
    waveHeight: 0.9,
    softness: 0.3,
    scale: 0.8,
    seed: 23,
  },
  "temple-dusk": {
    origin: "bottom",
    color1: "chart-3",
    color2: "chart-5",
    color3: "chart-4",
    color4: "transparent",
    color5: "transparent",
    height: 0.55,
    waveHeight: 0.35,
    softness: 0.9,
    grain: 0.4,
    speed: 0.7,
  },
  "comet-thread": {
    shape: "wave",
    color1: "chart-3",
    color2: "chart-5",
    color3: "accent",
    color4: "chart-2",
    color5: "transparent",
  },
  "river-of-gold": {
    shape: "wave",
    color1: "chart-4",
    color2: "accent",
    color3: "transparent",
    color4: "transparent",
    color5: "transparent",
    position: 0.6,
    tilt: -14,
    waveHeight: 0.8,
    spread: 0.75,
    layerOffset: 0.7,
    ripple: 0,
    speed: 0.7,
    seed: 41,
  },
  "monsoon-wave": {
    shape: "wave",
    color1: "chart-2",
    color2: "chart-3",
    color3: "chart-5",
    color4: "chart-1",
    color5: "chart-4",
    position: 0.4,
    rainbow: 1,
    waveHeight: 0.25,
    ripple: 0.9,
    detail: 0.9,
    spread: 0.2,
    scale: 0.6,
    seed: 12,
  },
  "morning-bands": {
    shape: "bands",
    color1: "chart-1",
    color2: "chart-2",
    color3: "chart-3",
    color4: "chart-4",
    color5: "chart-5",
    grain: 0,
  },
  "misty-morning": {
    shape: "bands",
    brightness: 1.5,
    color1: "chart-1",
    color2: "chart-2",
    color3: "chart-3",
    color4: "chart-4",
    color5: "chart-5",
    speed: 0.6,
    scale: 1.6,
    glow: 0.7,
    grain: 0.5,
  },
  "evening-tide": {
    shape: "bands",
    origin: "bottom",
    angle: 80,
    bands: 5,
    color1: "chart-3",
    color2: "chart-5",
    color3: "accent",
    color4: "chart-4",
    color5: "transparent",
    glow: 0,
    grain: 0.1,
  },
} as const satisfies Record<NonNullable<DawnGlowProps["preset"]>, Partial<DawnGlowProps>>;

/** The preset made for each shape, which the shape takes when no preset is named. */
export const dawnGlowHomes = {
  curtain: "first-light",
  wave: "comet-thread",
  bands: "morning-bands",
} as const satisfies Record<
  NonNullable<DawnGlowProps["shape"]>,
  NonNullable<DawnGlowProps["preset"]>
>;

/** The drawing of the shapes that need a shader, fetched when the shape is first shown. */
const engines = {
  curtain: () => import("./dawn-glow-curtain.engine").then((engine) => engine.createCurtain),
  wave: () => import("./dawn-glow-wave.engine").then((engine) => engine.createWave),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const limits: Readonly<Record<string, readonly [number, number]>> = {
  scale: [0.5, 2],
  height: [0.1, 1],
  layers: [1, 3],
  tilt: [-45, 45],
  angle: [60, 120],
  bands: [2, 6],
  brightness: [0.2, 2],
  speed: [0, 3],
  colorSpeed: [0, 2],
  pointerPull: [0, 2],
  seed: [1, 999],
};

interface DrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: DawnGlowLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
}

/** The layer a shader draws on. Each shape gets a canvas of its own, so none inherits another's. */
function Drawing({ box, look, quiet, onScreen, still, paused }: DrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = dawnGlowStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const { canvas, failed } = useBackground(
    box,
    engines[look.shape === "wave" ? "wave" : "curtain"],
    {
      settings: look,
      quiet,
      running: onScreen && !(paused && ran),
      still: still || (paused && !ran),
    },
  );
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, dawnGlowColors(look), quiet, { on: failed });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={dawnGlowStill(look)} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

const shade = (share: number) =>
  share >= 1 ? "black" : `color-mix(in srgb, black ${(share * 100).toFixed(2)}%, transparent)`;

/** A fine grain as an image of its own, so it needs nothing to load. */
const film = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

/** The slow slanted bands, which are plain CSS. */
function Bands({ box, look, quiet }: Pick<DrawingProps, "box" | "look" | "quiet">) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = dawnGlowStyles();
  const colors = dawnGlowColors(look);
  const strength = glowStrength[look.intensity] * look.opacity;
  // Along the slanted gradient, one box width across is this many cqw.
  const round = 100 * look.scale * Math.sin((look.angle * Math.PI) / 180);
  const along = (share: number) => `${(round * share).toFixed(3)}cqw`;
  const each = 1 / Math.round(look.bands);
  const start = glowStart(look.seed);
  const gap = shade(glowGap(look.glow));
  // What the fade at the edges leaves, one way and the other.
  const edge = look.edgeFade * 50;
  const rim = (way: string) =>
    `linear-gradient(${way}, transparent, black ${edge}%, black ${100 - edge}%, transparent)`;
  const fade = `linear-gradient(to ${look.origin === "top" ? "bottom" : "top"}, ${glowFade
    .map(([at, share]) => `${shade(share)} ${at * 100}%`)
    .join(", ")})`;
  useQuietMask(box, layer, colors, quiet, { most: Math.max(0.01, strength) });
  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      <style href="kolam-glow" precedence="kolam">
        {glowKeyframes}
      </style>
      <div
        className={styles.light()}
        style={
          {
            opacity: strength,
            filter: look.brightness === 1 ? undefined : `brightness(${look.brightness})`,
            maskImage: [fade, ...(edge > 0 ? [rim("90deg"), rim("0deg")] : [])].join(", "),
            maskComposite: "intersect",
            // Nothing moves at 0, and a cycle can't last for ever.
            "--k-speed": Math.max(look.speed, 1e-4),
            "--k-scale": look.scale,
          } as CSSProperties
        }
      >
        <div
          className={styles.bands()}
          style={{
            maskImage: `repeating-linear-gradient(${look.angle}deg, ${gap} ${along(-start * each)}, black ${along((0.5 - start) * each)}, ${gap} ${along((1 - start) * each)})`,
          }}
        >
          <div
            className={styles.colours()}
            style={{
              backgroundImage: `repeating-linear-gradient(${look.angle}deg, ${[...colors, colors[0]]
                .map((color, index) => `${color} ${along(index / colors.length - start)}`)
                .join(", ")})`,
            }}
          />
        </div>
        {look.grain > 0 ? (
          <div
            className={styles.grain()}
            style={{ backgroundImage: film, opacity: look.grain * 0.7 }}
          />
        ) : null}
      </div>
    </div>
  );
}

/**
 * Light at dawn behind its content, in theme colours. `shape` picks one of three: one smooth curtain
 * of blended colour that hangs from the top, one glowing band across the middle of the box, or slow
 * slanted bands drawn in plain CSS. The curtain and the wave are drawn with WebGL2: they reach for
 * the pointer, and a click sends a movement through them. Behind content marked `data-quiet` the
 * light is softened, so text there stays readable. It stops off screen and in a hidden tab; with
 * reduced motion it holds one still frame, and without WebGL2 a still CSS version shows.
 */
export function DawnGlow(props: DawnGlowProps) {
  const asked: Omit<DawnGlowProps, "preset"> = withPreset<DawnGlowProps>(props, dawnGlowPresets);
  // What is left open comes from the preset made for the style.
  const {
    paused = false,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    progress,
    ...rest
  } = withPreset<DawnGlowProps>(
    { ...asked, preset: dawnGlowHomes[asked.shape ?? "curtain"] },
    dawnGlowPresets,
  );
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const { look: set, others } = splitLook(rest, dawnGlowDefaults, limits);
  const look = progress === undefined ? set : { ...set, progress };
  const quiet = { quietZone, quietPadding, quietFeather, quietShape };

  return (
    <div
      {...others}
      ref={shareRef(own, ref)}
      data-slot="dawn-glow"
      data-glow={look.shape}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={dawnGlowStyles().root({ className })}
    >
      {look.shape === "bands" ? (
        <Bands box={own} look={look} quiet={quiet} />
      ) : (
        <Drawing
          key={look.shape}
          box={own}
          look={look}
          quiet={quiet}
          onScreen={onScreen}
          still={still}
          paused={paused}
        />
      )}
      {children}
    </div>
  );
}
