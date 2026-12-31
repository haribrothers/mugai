/** A look or a link on some words. */
export interface PageMark {
  type: string;
  attrs?: Record<string, unknown>;
}
/** One block of a page, or one piece of the words in it. */
export interface PageNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: PageNode[];
  marks?: PageMark[];
  text?: string;
}
/** The words of a page as blocks: a node of the type "doc" with the blocks as its content. */
export type PageDoc = PageNode;

/** What can stand behind words and callouts. */
export const pageTones = ["grey", "green", "marigold", "blue", "pink", "violet", "red", "teal"] as const;
export type PageTone = (typeof pageTones)[number];
/** Anything else that a page might say about its colour falls back to the first one. */
export const toneOf = (value: unknown, otherwise: PageTone): PageTone =>
  pageTones.find((tone) => tone === value) ?? otherwise;

/** All words in a block, without their looks. */
export const textOf = (node?: PageNode): string =>
  node ? (node.type === "hardBreak" ? "\n" : (node.text ?? (node.content ?? []).map(textOf).join(""))) : "";

/** Where a block is: its place in the page, then in that block, and so on. "2.0.1" */
export type PagePath = string;
export const pathTo = (parent: PagePath, i: number): PagePath => (parent ? `${parent}.${i}` : String(i));

export const nodeAt = (doc: PageDoc, path: PagePath): PageNode | undefined =>
  path.split(".").reduce<PageNode | undefined>((node, i) => node?.content?.[Number(i)], doc);
/** The page with one block changed. `change` gives the new block, or null to take it out. */
export function changeAt(doc: PageDoc, path: PagePath, change: (node: PageNode) => PageNode | null): PageDoc {
  const go = (node: PageNode, [i, ...rest]: number[]): PageNode | null => {
    if (i === undefined) return change(node);
    const content = node.content ?? [];
    const child = content[i];
    if (!child) return node;
    const next = go(child, rest);
    return { ...node, content: content.flatMap((c, at) => (at === i ? (next ?? []) : c)) };
  };
  return go(doc, path.split(".").map(Number)) ?? doc;
}
/** Every heading of the page, for its contents. */
export function headingsOf(doc: PageDoc): { path: PagePath; level: number; text: string }[] {
  const found: ReturnType<typeof headingsOf> = [];
  const look = (node: PageNode, path: PagePath) => {
    if (node.type === "heading")
      found.push({ path, level: Number(node.attrs?.level) || 1, text: textOf(node).trim() });
    else node.content?.forEach((child, i) => void look(child, pathTo(path, i)));
  };
  look(doc, "");
  return found;
}

/** Links that lead out. Anything else, such as a script, is no address. */
export const safeLink = (value: unknown) =>
  typeof value === "string" && /^(https?:|mailto:|tel:)/i.test(value.trim()) ? value.trim() : undefined;

const tags: Record<string, string> = {
  B: "bold",
  STRONG: "bold",
  I: "italic",
  EM: "italic",
  U: "underline",
  S: "strike",
  STRIKE: "strike",
  DEL: "strike",
  CODE: "code",
};
const parse = <T>(value: string | undefined): T | undefined => {
  try {
    return value ? JSON.parse(value) : undefined;
  } catch {
    return undefined;
  }
};
/** Reads a line back out of the page after somebody wrote in it. */
export function readLine(line: Element): PageNode[] {
  const out: PageNode[] = [];
  const add = (node: PageNode, marks: PageMark[]) => {
    const before = out.at(-1);
    const same = JSON.stringify(before?.marks ?? []) === JSON.stringify(marks);
    if (node.type === "text" && before?.type === "text" && same) before.text = `${before.text}${node.text}`;
    else out.push(marks.length ? { ...node, marks } : node);
  };
  const walk = (el: Node, marks: PageMark[]) => {
    for (const child of el.childNodes) {
      if (child instanceof Text) {
        if (child.data) add({ type: "text", text: child.data.replace(/\u00a0/g, " ") }, marks);
      } else if (child instanceof HTMLElement) {
        const whole = parse<PageNode>(child.dataset.node);
        const mark =
          parse<PageMark>(child.dataset.mark) ??
          (tags[child.tagName] && { type: tags[child.tagName] as string });
        const has = mark && marks.some((m) => m.type === mark.type);
        if (whole) add(whole, []);
        else if (child.tagName === "BR") add({ type: "hardBreak" }, []);
        else walk(child, mark && !has ? [...marks, mark] : marks);
      }
    }
  };
  walk(line, []);
  // The break that the browser keeps at the end of a line only holds it open.
  if (out.at(-1)?.type === "hardBreak") out.pop();
  return out;
}
