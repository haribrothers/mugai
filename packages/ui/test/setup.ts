import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup);

// What jsdom has no answer for. A part only asks; nothing here is measured.
class Watcher {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
Object.assign(globalThis, { ResizeObserver: Watcher, IntersectionObserver: Watcher });
window.matchMedia = (query) =>
  ({
    // Reduced motion, so that nothing is on its way while a test looks.
    matches: query.includes("reduced-motion: reduce"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
    onchange: null,
  }) as MediaQueryList;
Element.prototype.scrollIntoView = () => {};
Element.prototype.getAnimations = () => [];
Element.prototype.setPointerCapture = () => {};
Element.prototype.releasePointerCapture = () => {};
Element.prototype.hasPointerCapture = () => false;
if (!globalThis.PointerEvent) globalThis.PointerEvent = MouseEvent as unknown as typeof PointerEvent;
HTMLCanvasElement.prototype.getContext = () => null;
