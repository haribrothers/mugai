import { flushSync } from "react-dom";
import { followMotion } from "#lib/motion";
import { reducedMotion } from "#lib/utils";

export const styleIds = ["quiet", "night", "studio"] as const;
export type StyleId = (typeof styleIds)[number];
export interface Theme {
  style: StyleId;
  dark: boolean;
  /** Stronger colours over any of the three styles. Every surface is then solid, in Glass too. */
  highContrast: boolean;
}

/** Puts a theme on <html>, where the style sheet reads it, so menus and dialogs in portals follow too. */
export function applyTheme({ style, dark, highContrast }: Theme, root = document.documentElement) {
  root.dataset.style = style;
  root.dataset.mode = dark ? "dark" : "light";
  if (highContrast) {
    root.dataset.contrast = "high";
    root.dataset.transparency = "reduce";
  } else {
    delete root.dataset.contrast;
    delete root.dataset.transparency;
  }
}

/** What surfaces are made of. It goes with every theme. */
export const lookIds = ["flat", "glass"] as const;
export type LookId = (typeof lookIds)[number];
/** How quickly and how freely things move. */
export const motionIds = ["standard", "expressive", "calm", "snappy", "productive"] as const;
export type MotionId = (typeof motionIds)[number];
/** The way of moving that goes with a look, while somebody hasn't picked one. */
export const motionOf: Record<LookId, MotionId> = { flat: "standard", glass: "expressive" };

/** Puts a look and a way of moving on <html>. What the device says about less movement or less transparency still wins. */
export function applyLook(look: LookId, motion = motionOf[look], root = document.documentElement) {
  root.dataset.look = look;
  root.dataset.motion = motion;
  followMotion(root);
}

/** Runs a change of theme or look inside a cross-fade, where the browser can. */
export function fadeTheme(change: () => void) {
  if (!document.startViewTransition || reducedMotion()) change();
  else document.startViewTransition(() => flushSync(change));
}
