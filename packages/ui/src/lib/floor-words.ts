import type { AreaWords, FloorPart, OpeningKind } from "#lib/floor";
import type { PieceGroup, PieceId } from "#lib/floor-pieces.generated";

/** The words that floor plans and furniture say by themselves. */
export interface FloorWords extends AreaWords {
  plan: string;
  open: (title: string) => string;
  title: string;
  summary: (title: string, rooms: number, area: string) => string;
  empty: string;
  noPicture: string;
  parts: Record<FloorPart["kind"], string>;
  /** A part and its size, for a screen reader. */
  part: (name: string, size: string) => string;
  room: (name: string, area: string) => string;
  move: string;
  length: string;
  lengthHint: string;
  thickness: string;
  walls: Record<"thin" | "normal" | "thick", string>;
  sized: (name: string, size: string) => string;
  remove: (part: string) => string;
  kind: string;
  width: string;
  depth: string;
  w: string;
  d: string;
  otherSide: string;
  otherHinge: string;
  roomName: string;
  nameRoom: string;
  commonNames: string;
  names: readonly string[];
  floorColour: string;
  blocked: string;
  noRoom: string;
  openings: Record<OpeningKind, string>;
  tools: Record<"select" | "wall" | "room" | "opening" | "measure" | "furniture", string>;
  /** The same tools in one word. */
  short: Record<"select" | "wall" | "room" | "opening" | "measure" | "furniture", string>;
  units: string;
  unit: { m: string; ft: string };
  options: string;
  countArea: string;
  areas: Record<"inside" | "middle", string>;
  showNames: string;
  showSizes: string;
  showMeasures: string;
  measureOutside: string;
  makeList: string;
  updateList: string;
  addFloor: string;
  picture: string;
  scale: string;
  removePicture: string;
  trace: string;
  search: string;
  find: string;
  rooms: string;
  add: string;
  nothing: (typed: string) => string;
  /** Each group in full, and in one word. */
  groups: Record<PieceGroup | "doors", readonly [name: string, short: string]>;
  /** Each piece, and other words that find it. */
  pieces: Record<PieceId, readonly [name: string, words: string]>;
  /** Other words that find a door or a window. */
  openingWords: Record<OpeningKind, string>;
}
