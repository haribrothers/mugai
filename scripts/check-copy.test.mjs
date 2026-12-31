import { expect, it } from "vitest";
import { findWords } from "./check-copy.mjs";

const texts = (code) => findWords("a.tsx", code).map((found) => found.text);

it("finds words in text, attributes, expressions and messages", () => {
  expect(texts("const a = <p>Save it</p>;")).toEqual(["Save it"]);
  expect(texts('const a = <button aria-label="Close" />;')).toEqual(["Close"]);
  expect(texts('const a = <p>{on ? "On" : "Off"}</p>;')).toEqual(["On", "Off"]);
  // biome-ignore lint/suspicious/noTemplateCurlyInString: this is code that is read, not text
  expect(texts("const a = <img alt={`Cover of ${name}`} />;")).toEqual(["Cover of"]);
  expect(texts('toast.error("It broke");')).toEqual(["It broke"]);
  expect(texts('toast({ title: "Gone", id: "a-b", action: { label: "Undo" } });')).toEqual(["Gone", "Undo"]);
  expect(texts("const a = <p>சமையல்</p>;")).toEqual(["சமையல்"]);
});
it("lets marks, names, code and handed-over words be", () => {
  expect(texts('const a = <p className="flex" id="top">↵ {words.open} · 12</p>;')).toEqual([]);
  expect(texts('const a = <p>{kind === "page" && icon}</p>;')).toEqual([]);
  expect(texts("const a = <b>Mugai</b>;")).toEqual([]);
  expect(texts("const a = <style>{`.row { color: red }`}</style>;")).toEqual([]);
});
it("says the line", () => {
  expect(findWords("a.tsx", "const a = (\n  <p>\n    Save\n  </p>\n);")[0].line).toBe(3);
});
