import type { Look } from "../src";

/** The eight looks every part is checked in: three styles by two modes, and high contrast in both. */
export const looks = {
  "quiet-light": { style: "quiet", dark: false, highContrast: false },
  "quiet-dark": { style: "quiet", dark: true, highContrast: false },
  "night-light": { style: "night", dark: false, highContrast: false },
  "night-dark": { style: "night", dark: true, highContrast: false },
  "studio-light": { style: "studio", dark: false, highContrast: false },
  "studio-dark": { style: "studio", dark: true, highContrast: false },
  "contrast-light": { style: "quiet", dark: false, highContrast: true },
  "contrast-dark": { style: "quiet", dark: true, highContrast: true },
} as const satisfies Record<string, Look>;
export type LookName = keyof typeof looks;
export const lookNames = Object.keys(looks) as LookName[];
