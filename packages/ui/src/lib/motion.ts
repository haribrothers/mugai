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

// How things move, for the parts moved by code. The same numbers as the style sheet's duration and ease tokens.
const ease = [0.16, 1, 0.3, 1] as const;
/** base: panels, tabs, lists. slow: a sheet that crosses the screen. slower: a bar that fills up. */
export const move = {
  base: { duration: 0.2, ease },
  slow: { duration: 0.32, ease },
  slower: { duration: 0.48, ease },
} as const;
/** The canvas camera, in milliseconds: one step of zoom, and a flight to something. */
export const camera = { step: 200, fly: 480 } as const;
