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
