import { describe, expect, it } from "vitest";
import { errors, errorWords } from "../src";

describe("error words", () => {
  it("every code says what is so and the way out, in whole sentences", () => {
    for (const [code, { title, way }] of Object.entries(errors)) {
      expect(code).toMatch(/^E_[A-Z_]+$/);
      expect(title.length, code).toBeGreaterThan(3);
      expect(way, code).toMatch(/[.?]$/);
      // The code is for a report, not for the person who reads the message.
      expect(`${title} ${way}`, code).not.toContain("E_");
    }
  });
  it("a code that isn't known reads as a fault of our own", () => {
    expect(errorWords("E_FROM_TOMORROW")).toBe(errors.E_BROKEN);
    expect(errorWords("toString")).toBe(errors.E_BROKEN);
  });
});
