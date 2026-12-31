/** A run of words in one way of writing, or the number of a source. */
export interface Words {
  text: string;
  as?: "strong" | "em" | "code";
  href?: string;
  cite?: number;
}
export type Block =
  | { kind: "text" | "head" | "quote"; words: Words[] }
  | { kind: "list"; ordered: boolean; items: Words[][] }
  | { kind: "tasks"; items: { done: boolean; words: Words[] }[] }
  | { kind: "code"; text: string }
  | { kind: "table"; rows: Words[][][] }
  | { kind: "rule" };

const marks =
  /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\((https?:[^)\s]+)\)|(?<![\w*])[*_]([^*_\n]+)[*_](?![\w*])|\[(\d{1,2})\]/g;
function inline(line: string): Words[] {
  const out: Words[] = [];
  let at = 0;
  for (const found of line.matchAll(marks)) {
    const [all, strong, code, name, href, em, cite] = found;
    if (found.index > at) out.push({ text: line.slice(at, found.index) });
    if (strong) out.push({ text: strong, as: "strong" });
    else if (code) out.push({ text: code, as: "code" });
    else if (name) out.push({ text: name, href });
    else if (em) out.push({ text: em, as: "em" });
    else out.push({ text: "", cite: Number(cite) });
    at = found.index + all.length;
  }
  if (at < line.length) out.push({ text: line.slice(at) });
  return out;
}

const task = /^\s*[-*]\s+\[([ xX])\]\s*(.*)/;
const bullet = /^\s*[-*]\s+(.*)/;
const number = /^\s*\d+[.)]\s+(.*)/;
const row = /^\s*\|(.*)\|\s*$/;
const starts = /^(```|#{1,4}\s|\s*[-*]\s+|\s*\d+[.)]\s+|>|\s*\|.*\|\s*$)/;

/** The Markdown that models write: enough for answers and pages, and forgiving while it is still arriving. */
export function readMarkdown(text: string): Block[] {
  const out: Block[] = [];
  const lines = text.replace(/\r/g, "").split("\n");
  let i = 0;
  /** The lines from here on that look alike. */
  const take = (like: RegExp) => {
    const got: string[][] = [];
    for (; i < lines.length; i++) {
      const found = like.exec(lines[i] ?? "");
      if (!found) break;
      got.push(found.slice(1));
    }
    return got;
  };
  while (i < lines.length) {
    const line = lines[i] ?? "";
    const head = /^#{1,4}\s+(.*)/.exec(line);
    if (!line.trim()) i++;
    else if (line.startsWith("```")) {
      const end = lines.findIndex((l, n) => n > i && l.startsWith("```"));
      out.push({ kind: "code", text: lines.slice(i + 1, end < 0 ? undefined : end).join("\n") });
      i = end < 0 ? lines.length : end + 1;
    } else if (head) {
      out.push({ kind: "head", words: inline(head[1] ?? "") });
      i++;
    } else if (/^-{3,}$/.test(line.trim())) {
      out.push({ kind: "rule" });
      i++;
    } else if (task.test(line))
      out.push({
        kind: "tasks",
        items: take(task).map(([box, words = ""]) => ({ done: box !== " ", words: inline(words) })),
      });
    else if (bullet.test(line) || number.test(line)) {
      const ordered = !bullet.test(line);
      const items = take(ordered ? number : bullet).map(([words = ""]) => inline(words));
      out.push({ kind: "list", ordered, items });
    } else if (line.startsWith(">")) {
      const words = take(/^>\s?(.*)/).join(" ");
      out.push({ kind: "quote", words: inline(words) });
    } else if (row.test(line)) {
      const rows = take(row)
        .map(([cells = ""]) => cells.split("|").map((cell) => cell.trim()))
        .filter((cells) => !cells.every((cell) => /^:?-+:?$/.test(cell)))
        .map((cells) => cells.map(inline));
      if (rows.length) out.push({ kind: "table", rows });
    } else {
      // The first line belongs here whatever it looks like: a mark that is still arriving is only a letter.
      const from = i++;
      while (i < lines.length && lines[i]?.trim() && !starts.test(lines[i] ?? "")) i++;
      out.push({ kind: "text", words: inline(lines.slice(from, i).join(" ")) });
    }
  }
  return out;
}

/** The words without the numbers of their sources, for the clipboard. */
export const withoutCites = (text: string) => text.replace(/\s?\[\d{1,2}\](?!\()/g, "");
