// The known answers that the core is checked with, against the WebAssembly build.
import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { calculate, type Line, loadRules, type Settings, type Trouble } from "../src/index";

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const json = (path: string) => JSON.parse(read(path).toString());
const written: { today: string; cases: { text: string; settings?: Settings; lines: object[] }[] } = json(
  "../../../fixtures/rules/calculations.json",
);
const exact: { cases: [text: string, want: string][] } = json(
  "../../../fixtures/rules/calculations-exact.json",
);
const words: Record<string, string> = json("../../copy/calculation.json");

const say = (t: Trouble) =>
  (words[t.code] ?? `no words for ${t.code}`).replace(/\{(\d)\}/g, (_, i) => t.facts?.[i] ?? "");
const plain = (l: Line) => ({
  ...l,
  ...(l.error && { error: say(l.error) }),
  ...(l.warn && { warn: say(l.warn) }),
});
const run = (text: string, settings: Settings = {}) =>
  calculate([{ id: "a", text }], settings, written.today)[0]?.lines ?? [];

beforeAll(() => loadRules(read("../dist/rules_bg.wasm")));

test("written cases", () => {
  expect(written.cases.length).toBeGreaterThan(100);
  for (const c of written.cases) expect(run(c.text, c.settings).map(plain), c.text).toEqual(c.lines);
});

test("exact sums and loans", () => {
  for (const [text, want] of exact.cases) {
    const line = run(text, { fixed: true })[0];
    const got =
      line?.error?.code === "dividesByZero" ? "zero" : line?.text?.replaceAll(",", "").replace("−", "-");
    expect(got, text).toBe(want);
  }
});

test("names carry on to the next block", () => {
  const [, next] = calculate(
    [
      { id: "a", text: "bill = 500" },
      { id: "b", text: "bill × 2" },
    ],
    {},
    written.today,
  );
  expect(next?.lines[0]).toMatchObject({ text: "1,000", uses: [] });
});

test("marks count like the editor's text, also after an emoji", () => {
  const text = "🍲 Dosa: 40";
  const [from, to] = run(text)[0]?.marks.at(-1) ?? [];
  expect(text.slice(from, to)).toBe("🍲 Dosa:");
});
