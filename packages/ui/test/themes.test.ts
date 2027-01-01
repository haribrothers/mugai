import { afterEach, describe, expect, it } from "vitest";
import { applyLook, applyTheme, camera, cn, motionOf, move } from "../src";

describe("applyTheme", () => {
  it("puts style, mode and contrast on the root, and takes contrast off again", () => {
    const root = document.createElement("html");
    applyTheme({ style: "night", dark: true, highContrast: true }, root);
    expect({ ...root.dataset }).toEqual({
      style: "night",
      mode: "dark",
      contrast: "high",
      transparency: "reduce",
    });
    applyTheme({ style: "studio", dark: false, highContrast: false }, root);
    expect({ ...root.dataset }).toEqual({ style: "studio", mode: "light" });
  });
});

describe("applyLook", () => {
  const root = document.documentElement;
  afterEach(() => {
    root.removeAttribute("style");
    for (const [name, ms] of [
      ["base", 200],
      ["slow", 320],
      ["slower", 480],
    ])
      root.style.setProperty(`--duration-${name}`, `${ms}ms`);
    applyLook("flat");
    root.removeAttribute("style");
  });

  it("brings the way of moving that goes with the look, unless somebody picked one", () => {
    applyLook("glass");
    expect(root.dataset).toMatchObject({ look: "glass", motion: motionOf.glass });
    applyLook("glass", "calm");
    expect(root.dataset.motion).toBe("calm");
    applyLook("flat");
    expect(root.dataset).toMatchObject({ look: "flat", motion: "standard" });
  });

  it("gives what code moves the times of the style sheet, in either unit", () => {
    root.style.setProperty("--duration-base", "280ms");
    root.style.setProperty("--duration-slower", ".56s");
    applyLook("glass");
    expect(move.base.duration).toBeCloseTo(0.28);
    expect(camera).toEqual({ step: 280, fly: 560 });
  });
});

it("a text size and a text colour of ours stand side by side", () => {
  expect(cn("text-ui text-foreground", "text-heading")).toBe("text-foreground text-heading");
  expect(cn("rounded-control", "rounded-card")).toBe("rounded-card");
  expect(cn("h-control [&_svg]:size-icon-sm", "h-10 [&_svg]:size-auto")).toBe("h-10 [&_svg]:size-auto");
});
