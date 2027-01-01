import type { Theme } from "../src";

/** The eight themes every part is checked in: three styles by two modes, and high contrast in both. */
export const themes = {
  "quiet-light": { style: "quiet", dark: false, highContrast: false },
  "quiet-dark": { style: "quiet", dark: true, highContrast: false },
  "night-light": { style: "night", dark: false, highContrast: false },
  "night-dark": { style: "night", dark: true, highContrast: false },
  "studio-light": { style: "studio", dark: false, highContrast: false },
  "studio-dark": { style: "studio", dark: true, highContrast: false },
  "contrast-light": { style: "quiet", dark: false, highContrast: true },
  "contrast-dark": { style: "quiet", dark: true, highContrast: true },
} as const satisfies Record<string, Theme>;
export type ThemeName = keyof typeof themes;
export const themeNames = Object.keys(themes) as ThemeName[];
