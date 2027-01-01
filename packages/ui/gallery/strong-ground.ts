import { palettes } from "../src";

/** Mixes a colour with white or near black, as a cover behind the window is softened: "left" is how much of it stays. */
const soft = (color: string, end: string, left: number) => `color-mix(in srgb, ${color} ${left}%, ${end})`;
const ends = {
  light: { end: "#ffffff", ground: 20, glow: 50, far: 40, near: 22, sun: 45 },
  dark: { end: "#050f0b", ground: 40, glow: 42, far: 40, near: 50, sun: 42 },
} as const;
const stripes = (mode: keyof typeof ends) => {
  const { end, ...left } = ends[mode];
  const colors = palettes.flatMap((palette) =>
    (["ground", "glow", "far", "near", "sun"] as const).map((name) => soft(palette[name], end, left[name])),
  );
  return `repeating-linear-gradient(115deg, ${colors.map((c, i) => `${c} ${i * 14}px ${(i + 1) * 14}px`).join(", ")})`;
};

/** Every colour a cover can have behind Glass, side by side and sharper than any cover draws them. What can be read over this can be read over each of them. */
export function strongGround() {
  const style = document.createElement("style");
  style.textContent = `[data-look="glass"]:not([data-transparency="reduce"]) { --look-backdrop: ${stripes("light")}; }
[data-look="glass"][data-mode="dark"]:not([data-transparency="reduce"]) { --look-backdrop: ${stripes("dark")}; }`;
  document.head.append(style);
}
