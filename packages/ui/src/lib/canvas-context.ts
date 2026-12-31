import { createContext, useContext } from "react";
import type { CanvasLook } from "#lib/canvas";

/** What the things on a canvas need to know about the canvas they stand on. */
export interface CanvasGround {
  /** Things without a look of their own are drawn by hand. */
  sketch: boolean;
  /** How large the canvas is shown: 1 is its real size. */
  zoom: number;
  /** A small picture of a canvas. Names shrink along with the rest. */
  picture: boolean;
}
const Ground = createContext<CanvasGround>({ sketch: false, zoom: 1, picture: false });
export const CanvasGroundProvider = Ground.Provider;
export const useCanvasGround = () => useContext(Ground);
/** Whether a thing is drawn by hand: its own look first, then the canvas's. */
export function useSketch(look?: CanvasLook) {
  const { sketch } = useCanvasGround();
  return look ? look === "sketch" : sketch;
}

/** What every thing on a canvas takes besides what it shows. */
export interface CanvasThingProps<Change> {
  /** Its size on the canvas, in px. */
  w?: number;
  h?: number;
  picked?: boolean;
  /** Somebody writes in it now. */
  writing?: boolean;
  /** Called when writing starts or stops. */
  onWriting?: (on: boolean) => void;
  /** Gets what changed. Without it the thing can only be looked at. */
  onChange?: (change: Partial<Change>) => void;
}
