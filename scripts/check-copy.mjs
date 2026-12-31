// Finds words written in a component. Every word a person reads comes from packages/copy, so that it can be
// corrected and translated in one place. Examples of the gallery and tests are exempt.
// Usage: node scripts/check-copy.mjs [file ...]
import { globSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseSync, Visitor } from "oxc-parser";

const root = resolve(fileURLToPath(import.meta.url), "../..");
const places = ["packages/{ui,screens,editor,canvas,pads}/src/**/*.{ts,tsx}", "apps/*/src/**/*.{ts,tsx}"];
const exempt = /(\.test\.tsx?|\.generated\.ts|\.d\.ts)$/;

/** Attributes that a person sees or hears. */
const spoken = new Set([
  "alt",
  "title",
  "label",
  "placeholder",
  "description",
  "hint",
  "note",
  "heading",
  "caption",
  "summary",
  "aria-label",
  "aria-description",
  "aria-placeholder",
  "aria-roledescription",
  "aria-valuetext",
]);
/** Two letters in a row, of any script. One letter or a sign is a mark, not a word. */
const wordy = (text) => /\p{L}\p{M}*\p{L}/u.test(text);
/** Names that stay the same in every language. */
const names = new Set(["Mugai"]);

/** The literal pieces an expression can come out as: "a", `a ${b}`, x ? "a" : "b", x && "a", "a" + b. */
function* literals(node) {
  if (!node) return;
  switch (node.type) {
    case "Literal":
      if (typeof node.value === "string") yield { text: node.value, at: node.start };
      break;
    case "TemplateLiteral":
      for (const part of node.quasis) yield { text: part.value.cooked ?? part.value.raw, at: part.start };
      break;
    case "ConditionalExpression":
      yield* literals(node.consequent);
      yield* literals(node.alternate);
      break;
    case "LogicalExpression":
      if (node.operator !== "&&") yield* literals(node.left);
      yield* literals(node.right);
      break;
    case "BinaryExpression":
      if (node.operator === "+") {
        yield* literals(node.left);
        yield* literals(node.right);
      }
      break;
    case "JSXExpressionContainer":
    case "ParenthesizedExpression":
    case "TSAsExpression":
    case "TSSatisfiesExpression":
    case "TSNonNullExpression":
      yield* literals(node.expression);
      break;
  }
}

/** The same in a message: toast({ title: "Copied", action: { label: "Undo" } }). */
function* told(node) {
  if (node?.type !== "ObjectExpression") return yield* literals(node);
  for (const { type, key, value } of node.properties)
    if (type === "Property" && (value.type === "ObjectExpression" || spoken.has(key.name)))
      yield* told(value);
}

/** The words written in one file, as { line, text }. */
export function findWords(file, code) {
  const { program, errors } = parseSync(file, code);
  if (errors.length) throw new Error(`${file}: ${errors[0].message}`);
  const found = [];
  const look = (pieces) => {
    for (const { text, at } of pieces) {
      const words = text.replace(/\s+/g, " ").trim();
      if (wordy(words) && !names.has(words))
        found.push({ line: code.slice(0, at).split("\n").length, text: words });
    }
  };
  // <style> and <script> hold code, not words.
  const inChildren = ({ openingElement, children }) => {
    if (["style", "script"].includes(openingElement?.name.name)) return;
    for (const child of children) {
      if (child.type === "JSXText")
        look([{ text: child.value, at: child.start + (/^\s*/.exec(child.value)?.[0].length ?? 0) }]);
      else if (child.type === "JSXExpressionContainer") look(literals(child));
    }
  };
  new Visitor({
    JSXElement: inChildren,
    JSXFragment: inChildren,
    JSXAttribute({ name, value }) {
      if (name.type === "JSXIdentifier" && spoken.has(name.name)) look(literals(value));
    },
    // The same attributes, handed over as an object: { "aria-label": "Close" }.
    Property({ key, value }) {
      if (key.type === "Literal" && String(key.value).startsWith("aria-") && spoken.has(key.value))
        look(literals(value));
    },
    // A message that is raised: toast("Copied"), toast.success("Copied").
    CallExpression({ callee, arguments: [message] }) {
      const called = callee.type === "MemberExpression" ? callee.object : callee;
      if (called.type === "Identifier" && called.name === "toast") look(told(message));
    },
  }).visit(program);
  return found;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const asked = process.argv.slice(2).map((f) => relative(root, resolve(f)));
  const files = asked.length
    ? asked
    : places.flatMap((p) => globSync(p, { cwd: root })).filter((f) => !exempt.test(f));
  let bad = 0;
  for (const file of files.sort())
    for (const { line, text } of findWords(file, readFileSync(resolve(root, file), "utf8"))) {
      bad++;
      console.error(`${file}:${line}  "${text.length > 80 ? `${text.slice(0, 77)}...` : text}"`);
    }
  if (bad) {
    console.error(
      `\n${bad} written in a component. Put the words in packages/copy and hand them to the part.`,
    );
    process.exit(1);
  }
  console.log(`${files.length} files, no words written in a component.`);
}
