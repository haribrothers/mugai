// Writes src/styles/tokens.css from src/tokens/tokens.json. Run it after every change to the JSON: pnpm --filter @mugai/ui tokens
// With --check it writes nothing and fails when the style sheet is behind.
import { readFileSync, writeFileSync } from "node:fs";

const here = (path) => new URL(path, import.meta.url);
const tokens = JSON.parse(readFileSync(here("../src/tokens/tokens.json"), "utf8"));
const styles = ["quiet", "night", "studio"];
const modes = ["light", "dark"];
const inTheme = (theme) =>
  [...tokens.color.tokens, ...tokens.shadow.tokens].map((t) => [t.name, t.value[theme]]);
const block = (selector, pairs) =>
  `${selector} {\n${pairs.map(([name, value]) => `  --${name}: ${value};`).join("\n")}\n}\n`;
const flat = (group) => tokens[group].tokens.map((t) => [t.name, t.value]);
const px = (name) => tokens.type.groups.flatMap((g) => g.styles).find((s) => s.name === name).fontSize;

/** A name that ends in a style's name belongs to that style: radius-card-quiet is radius-card in Quiet. */
const own = (pairs, style) =>
  pairs.filter(([n]) => n.endsWith(`-${style}`)).map(([n, v]) => [n.slice(0, -style.length - 1), v]);
const shared = (pairs) => pairs.filter(([n]) => !styles.some((s) => n.endsWith(`-${s}`)));
const sized = [...flat("size"), ...flat("radius")];

const out = [
  "/* Written by scripts/make-tokens.mjs from src/tokens/tokens.json. Change the JSON, not this file. */\n",
];
out.push(
  block(":root", [
    ...shared(sized),
    ...["duration", "ease", "layer", "opacity"].flatMap(flat),
    ...flat("spacing").map(([n, v]) => [n.replace(".", "\\."), v]),
    ["font-hand", tokens.type.families.hand],
    ...["mini", "tiny", "mono", "body", "read", "heading", "title", "large", "display"].map((n) => [
      `size-${n}`,
      px(`text-${n}`),
    ]),
  ]),
);
for (const style of styles)
  out.push(
    block(style === "quiet" ? ':root, [data-style="quiet"]' : `[data-style="${style}"]`, [
      ...own(sized, style),
      ["font-sans", tokens.type.families[`${style}-sans`]],
      ["font-mono", tokens.type.families[`${style}-mono`]],
    ]),
  );
for (const style of styles)
  for (const mode of modes) {
    const at = `[data-style="${style}"][data-mode="${mode}"]`;
    out.push(
      block(
        at === '[data-style="quiet"][data-mode="light"]' ? `:root, ${at}` : at,
        inTheme(`${style}-${mode}`),
      ),
    );
  }

// High contrast lies over any of the three styles, which keep their type, corners and layout. The frame is the style's own, so only Quiet's changes here.
for (const mode of modes) {
  const plain = new Map(inTheme(`quiet-${mode}`));
  const changed = inTheme(`contrast-${mode}`).filter(([n, v]) => plain.get(n) !== v);
  const frame = ([n]) => n === "frame" || n.startsWith("frame-");
  out.push(
    block(
      `[data-contrast="high"][data-mode="${mode}"][data-style]`,
      changed.filter((p) => !frame(p)),
    ),
  );
  out.push(block(`[data-contrast="high"][data-mode="${mode}"][data-style="quiet"]`, changed.filter(frame)));
}

// Words on paper that stays light, or on the one fill that is the other way round, take the other mode's inks.
const inks = (mode) => inTheme(`quiet-${mode}`).filter(([n]) => n.startsWith("cv-") || n === "code-word");
out.push(block('[data-inks="light"], [data-mode="dark"] [data-inks="flip"]', inks("light")));
out.push(block('[data-mode="light"] [data-inks="flip"]', inks("dark")));

// The frame lights up the inks of kinds, folders and paints. What lies on the sheet inside a frame takes the sheet's again.
const lit = tokens.color.tokens
  .map((t) => t.name)
  .filter(
    (n) =>
      (/^obj-.*-ink$/.test(n) && n !== "obj-project-ink") ||
      /^cv-(?!paper|ink|none).*-line$/.test(n) ||
      n.startsWith("fold-"),
  );
out.push(
  block(
    "[data-style]",
    lit.map((n) => [`sheet-${n}`, `var(--${n})`]),
  ),
);
out.push(
  block(
    ".off-frame",
    lit.map((n) => [n, `var(--sheet-${n})`]),
  ),
);

const css = out.join("\n"),
  file = here("../src/styles/tokens.css");
if (process.argv.includes("--check")) {
  if (readFileSync(file, "utf8") !== css) {
    console.error(
      "src/styles/tokens.css is behind src/tokens/tokens.json. Run: pnpm --filter @mugai/ui tokens",
    );
    process.exit(1);
  }
} else writeFileSync(file, css);
