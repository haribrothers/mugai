import { execFileSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const ui = join(import.meta.dirname, "../packages/ui");

it("the style sheet is what the tokens make", () => {
  execFileSync("node", [join(ui, "scripts/make-tokens.mjs"), "--check"]);
});

it("no part has a colour or a blur of its own", () => {
  // #0000 is nothing at all: a shadow that is off. The palettes of covers are pictures: they are drawn with colours that no theme changes.
  const files = globSync("src/{parts,kolam}/*.{ts,tsx}", { cwd: ui }).filter(
    (f) => !/(palettes\.ts|cover\.tsx)$/.test(f),
  );
  expect(files.length).toBeGreaterThan(40);
  for (const file of files) {
    const code = readFileSync(join(ui, file), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    const raw =
      code.match(/#(?!0000\b)[0-9a-f]{3,8}\b(?!-)|\b(?:rgba?|hsla?|oklch)\(|\b(?:backdrop-)?blur-/gi) ?? [];
    expect(raw, file).toEqual([]);
  }
});

it("no part draws a surface of its own, so every one follows the look", () => {
  // What lies on a canvas is drawn like the shapes beside it, and the ground of a square code stays solid.
  const files = globSync("src/parts/*.tsx", { cwd: ui }).filter(
    (f) => !/(canvas-item|canvas-lists|qr-code)\.tsx$/.test(f),
  );
  for (const file of files) {
    const own = [...readFileSync(join(ui, file), "utf8").matchAll(/"([^"\n]*)"/g)]
      .map(([, names]) => names.split(" "))
      .filter(
        (names) =>
          (names.includes("border") && names.includes("bg-surface")) ||
          (names.includes("bg-popover") && names.includes("shadow-overlay")),
      )
      .map((names) => names.join(" "));
    expect(own, `${file}: use look-card, look-field or look-float`).toEqual([]);
  }
});
