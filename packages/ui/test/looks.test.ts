import { describe, expect, it } from "vitest";
import { applyLook, cn } from "../src";

describe("applyLook", () => {
  it("puts style, mode and contrast on the root, and takes contrast off again", () => {
    const root = document.createElement("html");
    applyLook({ style: "night", dark: true, highContrast: true }, root);
    expect({ ...root.dataset }).toEqual({ style: "night", mode: "dark", contrast: "high" });
    applyLook({ style: "studio", dark: false, highContrast: false }, root);
    expect({ ...root.dataset }).toEqual({ style: "studio", mode: "light" });
  });
});

it("a text size and a text colour of ours stand side by side", () => {
  expect(cn("text-ui text-foreground", "text-heading")).toBe("text-foreground text-heading");
  expect(cn("rounded-control", "rounded-card")).toBe("rounded-card");
});
