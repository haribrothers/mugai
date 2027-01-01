import { MotionGlobalConfig } from "motion/react";

// Somebody whose device asks for less motion gets none: what code moves goes straight to where it ends, as what the style sheet moves does.
if (typeof matchMedia === "function") {
  const less = matchMedia("(prefers-reduced-motion: reduce)");
  const follow = () => {
    MotionGlobalConfig.skipAnimations = less.matches;
  };
  follow();
  less.addEventListener("change", follow);
}

// How things move, for the parts moved by code. These are the standard times, until followMotion reads others.
type Ease = [number, number, number, number];
const ease: Ease = [0.16, 1, 0.3, 1];
/** base: panels, tabs, lists. slow: a sheet that crosses the screen. slower: a bar that fills up. */
export const move: Record<"base" | "slow" | "slower", { duration: number; ease: Ease }> = {
  base: { duration: 0.2, ease },
  slow: { duration: 0.32, ease },
  slower: { duration: 0.48, ease },
};
/** The canvas camera, in milliseconds: one step of zoom, and a flight to something. */
export const camera = { step: 200, fly: 480 };

/** Reads the times from the style sheet again, after the way of moving changed. What starts to move next uses them. */
export function followMotion(root: HTMLElement) {
  const css = getComputedStyle(root);
  for (const name of ["base", "slow", "slower"] as const) {
    const text = css.getPropertyValue(`--duration-${name}`).trim();
    const ms = Number.parseFloat(text) * (/\ds$/.test(text) ? 1000 : 1);
    if (ms) move[name] = { duration: ms / 1000, ease };
  }
  camera.step = move.base.duration * 1000;
  camera.fly = move.slower.duration * 1000;
}
