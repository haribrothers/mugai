import { describe, expect, it } from "vitest";
import { applyTheme, cn } from "../src";

describe("applyTheme", () => {
  it("puts style, mode and contrast on the root, and takes contrast off again", () => {
    const root = document.createElement("html");
    applyTheme({ style: "night", dark: true, highContrast: true }, root);
    expect({ ...root.dataset }).toEqual({ style: "night", mode: "dark", contrast: "high" });
    applyTheme({ style: "studio", dark: false, highContrast: false }, root);
    expect({ ...root.dataset }).toEqual({ style: "studio", mode: "light" });
  });
});

it("a text size and a text colour of ours stand side by side", () => {
  expect(cn("text-ui text-foreground", "text-heading")).toBe("text-foreground text-heading");
  expect(cn("rounded-control", "rounded-card")).toBe("rounded-card");
});
