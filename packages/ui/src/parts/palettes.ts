/** A cover's own colours. They are the same in every look, so they are values here and not names of the theme. */
export interface Palette {
  id: string;
  ground: string;
  glow: string;
  high: string;
  low: string;
  far: string;
  near: string;
  sun: string;
}
const leaf: Palette = {
  id: "green",
  ground: "#1d5b45",
  glow: "#8fd3ae",
  high: "#cfe6da",
  low: "#f6f1dc",
  far: "#a4cbb5",
  near: "#175040",
  sun: "#f8b63c",
};
export const palettes: readonly Palette[] = [
  leaf,
  {
    id: "marigold",
    ground: "#f0a321",
    glow: "#ffe2a0",
    high: "#fcdca0",
    low: "#fff2d8",
    far: "#efbb62",
    near: "#b0610c",
    sun: "#fffaf0",
  },
  {
    id: "paper",
    ground: "#dfe9e3",
    glow: "#ffffff",
    high: "#dde8e3",
    low: "#f8f6ee",
    far: "#c3d3cb",
    near: "#6d8a7c",
    sun: "#ffffff",
  },
  {
    id: "night",
    ground: "#0d251c",
    glow: "#f6c766",
    high: "#081811",
    low: "#1b4535",
    far: "#1f5140",
    near: "#071510",
    sun: "#f5e7bf",
  },
  {
    id: "blue",
    ground: "#29548d",
    glow: "#bcd8f7",
    high: "#c3d8f0",
    low: "#f9ecd9",
    far: "#93b4db",
    near: "#234a7e",
    sun: "#ffdca6",
  },
  {
    id: "pink",
    ground: "#93406a",
    glow: "#fbd3e2",
    high: "#f4d0dd",
    low: "#fdf0e4",
    far: "#dba0b8",
    near: "#81345a",
    sun: "#fff3da",
  },
  {
    id: "violet",
    ground: "#52438a",
    glow: "#ddd2fb",
    high: "#d9cff2",
    low: "#fbeaea",
    far: "#ae9edb",
    near: "#483a7a",
    sun: "#ffe4bd",
  },
  {
    id: "clay",
    ground: "#a35327",
    glow: "#ffdcbd",
    high: "#f5d3b8",
    low: "#fdf2df",
    far: "#d99f7b",
    near: "#8f461f",
    sun: "#fff5e4",
  },
];
export const paletteOf = (id?: string): Palette => palettes.find((p) => p.id === id) ?? leaf;
