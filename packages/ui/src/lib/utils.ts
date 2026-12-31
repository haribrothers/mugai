import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** Mugai's own text sizes and corners. Without this list they are read as colours, and the colour beside them is dropped. */
export const mergeConfig = {
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "mini",
            "tiny",
            "meta",
            "ui",
            "mono",
            "body",
            "read",
            "heading",
            "title",
            "large",
            "display",
          ],
        },
      ],
      rounded: [{ rounded: ["tick", "mark", "badge", "control", "inner", "overlay", "card"] }],
    },
  },
};
const twMerge = extendTailwindMerge(mergeConfig);

/** Joins class names and lets later Tailwind classes win over earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
/** The corners of a square with an icon in it, at any size. */
export const tileRadius = (size: number) => Math.max(4, Math.round(size * 0.27));
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
