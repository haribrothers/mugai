import type { PointerEvent as ReactPointerEvent } from "react";

export interface Grab {
  onStart: () => void;
  onMove: (x: number, y: number) => void;
  /** `dropped` is false when Escape or the system ended it: everything then stays as it was. */
  onEnd: (dropped: boolean) => void;
}
const edge = 44;
/** Scrolls the list under the pointer while something is held near its edge. */
function scrollNear(x: number, y: number) {
  const box = document.elementFromPoint?.(x, y)?.closest<HTMLElement>("[data-scrolls]");
  if (!box) return;
  const r = box.getBoundingClientRect();
  const push = (before: number, after: number) =>
    before > 0 ? -Math.min(before, edge) / 4 : after > 0 ? Math.min(after, edge) / 4 : 0;
  box.scrollTop += push(r.top + edge - y, y - r.bottom + edge);
  box.scrollLeft += push(r.left + edge - x, x - r.right + edge);
}

/** Follows a press that turns into a drag. A mouse has to move 5 px first; a finger has to stay still for a moment, so that a swipe still scrolls. */
export function grab(e: ReactPointerEvent, { onStart, onMove, onEnd }: Grab) {
  const from = e.target as HTMLElement;
  if (e.button !== 0 || e.ctrlKey) return;
  if (from.closest("input, textarea, select, [contenteditable], [data-no-drag]")) return;
  const touch = e.pointerType === "touch";
  const start = { x: e.clientX, y: e.clientY };
  let { x, y } = start;
  let on = false;
  let armed = !touch;
  let frame = 0;
  const hold = touch ? setTimeout(() => (armed = true), 260) : undefined;
  const tick = () => {
    scrollNear(x, y);
    frame = requestAnimationFrame(tick);
  };
  const end = (dropped: boolean) => {
    clearTimeout(hold);
    cancelAnimationFrame(frame);
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", cancel);
    removeEventListener("keydown", key, true);
    removeEventListener("touchmove", still);
    delete document.documentElement.dataset.dragging;
    if (on) onEnd(dropped);
  };
  const move = (m: PointerEvent) => {
    x = m.clientX;
    y = m.clientY;
    if (!on) {
      const far = Math.hypot(x - start.x, y - start.y);
      if (!armed) return far > 8 ? end(false) : undefined;
      if (far < 5) return;
      on = true;
      document.documentElement.dataset.dragging = "";
      getSelection()?.removeAllRanges();
      frame = requestAnimationFrame(tick);
      onStart();
    }
    onMove(x, y);
  };
  const up = () => {
    if (on) {
      // The press that ends a drag is not a click on what is under it.
      const eat = (click: MouseEvent) => {
        click.preventDefault();
        click.stopPropagation();
      };
      addEventListener("click", eat, { capture: true, once: true });
      setTimeout(() => removeEventListener("click", eat, { capture: true }), 60);
    }
    end(true);
  };
  const cancel = () => end(false);
  const key = (k: KeyboardEvent) => {
    if (k.key !== "Escape" || !on) return;
    k.preventDefault();
    k.stopPropagation();
    end(false);
  };
  const still = (t: TouchEvent) => armed && t.preventDefault();
  addEventListener("pointermove", move);
  addEventListener("pointerup", up);
  addEventListener("pointercancel", cancel);
  addEventListener("keydown", key, true);
  if (touch) addEventListener("touchmove", still, { passive: false });
}
