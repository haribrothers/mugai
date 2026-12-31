/** What is measured inside the page. Each function is sent there as it is, so it can use nothing from outside itself. */

/** Text that is too faint for its ground: under 4.5 to 1, or 3 to 1 when it is large. In high contrast under 7, or 4.5. */
export function faintText(high: boolean): { read: number; faint: string[]; moving: number } {
  type Rgba = [number, number, number, number];
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const pen = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
  const known = new Map<string, Rgba>();
  // The browser turns any way of writing a colour into four numbers.
  const rgba = (color: string): Rgba => {
    let made = known.get(color);
    if (!made) {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = color;
      pen.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = pen.getImageData(0, 0, 1, 1).data;
      made = [r, g, b, a / 255];
      known.set(color, made);
    }
    return made;
  };
  const over = (top: Rgba, under: Rgba): Rgba => {
    const mix = (i: 0 | 1 | 2) => top[i] * top[3] + under[i] * (1 - top[3]);
    return [mix(0), mix(1), mix(2), 1];
  };
  const light = ([r, g, b]: Rgba) => {
    const line = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    return 0.2126 * line(r) + 0.7152 * line(g) + 0.0722 * line(b);
  };
  /** The solid colour behind an element, or null over a picture or in something that is fading. */
  const groundOf = (from: Element): Rgba | null => {
    const layers: Rgba[] = [];
    let fade = 1;
    for (let el: Element | null = from; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      fade *= Number(style.opacity);
      if (fade < 0.99 || style.backgroundImage !== "none") return null;
      const color = rgba(style.backgroundColor);
      if (color[3] > 0) layers.push(color);
      if (color[3] > 0.99) return layers.reduceRight((under, top) => over(top, under));
      if (el.querySelector(":scope > [data-cover], :scope > canvas")) return null;
    }
    return null;
  };

  const faint: string[] = [];
  let read = 0;
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const el = texts.currentNode.parentElement;
    const text = texts.currentNode.textContent?.trim() ?? "";
    if (!el || !/[\p{L}\p{N}]/u.test(text)) continue;
    if (
      el.closest(
        "svg, style, [aria-hidden=true], .sr-only, [disabled], [aria-disabled=true], [data-disabled], [inert], [data-cover]",
      )
    )
      continue;
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    if (!box.width || !box.height || style.visibility === "hidden") continue;
    const ground = groundOf(el);
    if (!ground) continue;
    read++;
    const a = light(over(rgba(style.color), ground));
    const b = light(ground);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const px = Number.parseFloat(style.fontSize);
    const large = px >= 24 || (px >= 18.6 && Number(style.fontWeight) >= 700);
    const least = high ? (large ? 4.5 : 7) : large ? 3 : 4.5;
    if (ratio < least) faint.push(`${ratio.toFixed(2)} instead of ${least}: "${text.slice(0, 40)}"`);
  }
  const moving = document
    .getAnimations()
    .filter(
      (a) => a.playState === "running" && a.effect?.getTiming().iterations === Number.POSITIVE_INFINITY,
    );
  return { read, faint, moving: moving.length };
}

/** Puts the focus on every control, and finds the ones without a visible sign of it and the outlines that a list, a strip or a card cuts off. */
export function cutOutlines(): { focused: number; cut: string[] } {
  const cut: string[] = [];
  let focused = 0;
  const controls = document.querySelectorAll<HTMLElement>(
    'button, a[href], input, textarea, select, [tabindex="0"]',
  );
  const scrolls = /auto|scroll|hidden|clip/;
  for (const el of controls) {
    if (el.tabIndex < 0 || el.matches(":disabled")) continue;
    const { width, height } = el.getBoundingClientRect();
    if (width < 4 || height < 4) continue;
    el.focus({ focusVisible: true } as FocusOptions);
    // Behind an open dialog the focus can't go there, and then nobody gets there either.
    if (document.activeElement !== el) continue;
    focused++;
    const style = getComputedStyle(el);
    const outline = Number.parseFloat(style.outlineWidth);
    if (style.outlineStyle === "none" || !outline) continue;
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
    const edge = outline + Number.parseFloat(style.outlineOffset);
    const box = el.getBoundingClientRect();
    const lost = { top: 0, bottom: 0, left: 0, right: 0 };
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const around = getComputedStyle(p);
      const frame = p.getBoundingClientRect();
      const extra = Number.parseFloat(around.overflowClipMargin) || 0;
      // Only at the end of the way: a row further along can still be scrolled into view.
      if (scrolls.test(around.overflowY)) {
        if (p.scrollTop <= 1) lost.top = Math.max(lost.top, frame.top - extra - (box.top - edge));
        if (p.scrollTop + p.clientHeight >= p.scrollHeight - 1)
          lost.bottom = Math.max(lost.bottom, box.bottom + edge - frame.bottom - extra);
      }
      if (scrolls.test(around.overflowX)) {
        if (p.scrollLeft <= 1) lost.left = Math.max(lost.left, frame.left - extra - (box.left - edge));
        if (p.scrollLeft + p.clientWidth >= p.scrollWidth - 1)
          lost.right = Math.max(lost.right, box.right + edge - frame.right - extra);
      }
      if (around.position === "fixed") break;
    }
    // Ten and more is a thing that is out of view, not an outline that is cut.
    const sides = Object.entries(lost).filter(([, by]) => by > 1 && by < 10);
    const name = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40);
    if (sides.length)
      cut.push(
        `${el.tagName.toLowerCase()} "${name}" by ${sides.map(([s, by]) => `${by.toFixed(0)} at the ${s}`)}`,
      );
  }
  return { focused, cut };
}
