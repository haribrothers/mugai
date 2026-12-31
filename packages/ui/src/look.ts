import { flushSync } from "react-dom";
import { reducedMotion } from "#lib/utils";

export const styleIds = ["quiet", "night", "studio"] as const;
export type StyleId = (typeof styleIds)[number];
export interface Look {
  style: StyleId;
  dark: boolean;
  /** Stronger colours over any of the three styles. */
  highContrast: boolean;
}

/** Puts a look on <html>, where the style sheet reads it, so menus and dialogs in portals follow too. */
export function applyLook({ style, dark, highContrast }: Look, root = document.documentElement) {
  root.dataset.style = style;
  root.dataset.mode = dark ? "dark" : "light";
  if (highContrast) root.dataset.contrast = "high";
  else delete root.dataset.contrast;
}

/** Runs a change of look inside a cross-fade, where the browser can. */
export function fadeLook(change: () => void) {
  if (!document.startViewTransition || reducedMotion()) change();
  else document.startViewTransition(() => flushSync(change));
}
