import { Check, Copy, Play } from "lucide-react";
import {
  createContext,
  Fragment,
  type MouseEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  changeAt,
  headingsOf,
  nodeAt,
  type PageDoc,
  type PageMark,
  type PageNode,
  type PagePath,
  pageTones,
  pathTo,
  readLine,
  safeLink,
  textOf,
  toneOf,
} from "#lib/page-doc";
import { cn, reducedMotion } from "#lib/utils";
import { useWords } from "#lib/words";
import { CodeWords } from "./canvas-item";
import { Glyph } from "./glyph";
import { IconPicker } from "./icon-picker";
import { LanguagePicker } from "./language-picker";
import { type PageAround, PageAroundContext, PageCard, PageMention, PagePicture } from "./page-cards";

export interface PageEditorProps extends PageAround {
  /** The words as blocks. */
  doc: PageDoc;
  /** Called with the whole page after every change. */
  onChange?: (doc: PageDoc) => void;
  /** False shows the page to read only. Default: true. */
  editable?: boolean;
  /** Shown in an empty page. */
  placeholder?: string;
  /** Names the page for a screen reader. */
  label?: string;
  /** Turns the address in a picture into one to show, or says why there is none. */
  picture?: (src: string) => string | "later" | "offline";
  /** The open conversations. Only their words are marked. Without it, all commented words are. */
  talks?: readonly string[];
  /** The conversation that is open beside the page. */
  at?: string | null;
  onTalk?: (id: string) => void;
  /** Follows a link that leads out. Without it, a page to read opens it in a new window. */
  onLink?: (address: string) => void;
  /** Runs shell code. Without it there is no button for that. */
  onRun?: (code: string) => void;
  /** Draws blocks of other kinds, such as a recording or a diagram. */
  draw?: (node: PageNode) => ReactNode;
  className?: string;
}

interface Sheet
  extends Pick<
    PageEditorProps,
    "placeholder" | "picture" | "talks" | "at" | "onTalk" | "onLink" | "onRun" | "draw"
  > {
  doc: PageDoc;
  editable: boolean;
  change: (path: PagePath, change: (node: PageNode) => PageNode | null) => void;
}
const SheetContext = createContext<Sheet | null>(null);
const useSheet = () => useContext(SheetContext) as Sheet;

/** What a line shows now, after somebody wrote in it. React doesn't know about that. */
const written = new WeakMap<Element, string>();

const plainMarks = { bold: "strong", italic: "em", underline: "u", strike: "s" } as const;
function Marked({ mark, children }: { mark: PageMark; children: ReactNode }) {
  const { talks, at, onTalk, onLink, editable } = useSheet();
  const { type, attrs = {} } = mark;
  const data = { "data-mark": JSON.stringify(mark) };
  const Plain = plainMarks[type as keyof typeof plainMarks];
  if (Plain) return <Plain {...data}>{children}</Plain>;
  if (type === "code")
    return (
      <code {...data} className="pg-code">
        {children}
      </code>
    );
  if (type === "highlight")
    return (
      <mark
        {...data}
        className="pg-mark"
        style={{ background: `var(--cv-${toneOf(attrs.color, "marigold")})` }}
      >
        {children}
      </mark>
    );
  if (type === "link") {
    const address = safeLink(attrs.href);
    const follow = (e: MouseEvent) => {
      if (!address || (editable && !onLink)) return;
      if (!onLink) return;
      e.preventDefault();
      onLink(address);
    };
    return (
      <a
        {...data}
        href={address}
        target="_blank"
        rel="noreferrer noopener"
        onClick={follow}
        className="pg-link"
      >
        {children}
      </a>
    );
  }
  if (type === "talk") {
    const id = String(attrs.id);
    if (talks && !talks.includes(id)) return <span {...data}>{children}</span>;
    // The list of conversations beside the page does the same for the keyboard.
    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: see above
      // biome-ignore lint/a11y/useKeyWithClickEvents: see above
      <span
        {...data}
        data-talk={id}
        onClick={() => onTalk?.(id)}
        className={cn(
          "rounded-mark border-b border-marigold bg-marigold-subtle",
          onTalk && "cursor-pointer",
          at === id && "border-b-2",
        )}
      >
        {children}
      </span>
    );
  }
  return <span {...data}>{children}</span>;
}

/** The words of one line with their looks, and the items that are mentioned in it. */
function Pieces({ content }: { content: PageNode[] }) {
  return content.map((node, i) => {
    const key = `${i}${node.type}`;
    if (node.type === "hardBreak") return <br key={key} />;
    if (node.type === "text")
      return (node.marks ?? []).reduceRight<ReactNode>(
        (inside, mark) => (
          <Marked key={key} mark={mark}>
            {inside}
          </Marked>
        ),
        <Fragment key={key}>{node.text}</Fragment>,
      );
    return (
      <span key={key} data-node={JSON.stringify(node)} contentEditable={false}>
        {node.type === "mention" ? <PageMention id={String(node.attrs?.id)} /> : textOf(node)}
      </span>
    );
  });
}

interface LineProps {
  node: PageNode;
  path: PagePath;
  as?: "p" | "h1" | "h2" | "h3" | "div";
  className?: string;
}
/** One line of words. While somebody writes in it the browser changes it, and it is drawn again only when something else did. */
function Line({ node, path, as: Tag = "p", className }: LineProps) {
  const { editable, placeholder, doc } = useSheet();
  const box = useRef<HTMLElement>(null);
  const content = node.content ?? [];
  const says = JSON.stringify(content);
  const drawn = useRef({ turn: 0, says, content });
  const shows = (box.current && written.get(box.current)) ?? drawn.current.says;
  if (shows !== says) drawn.current = { turn: drawn.current.turn + 1, says, content };
  const { turn, content: shown } = drawn.current;
  const words = useMemo(() => <Pieces content={shown} />, [shown]);
  const alone = (doc.content?.length ?? 0) < 2 && path === "0" && !content.length;
  const tone = pageTones.find((t) => t === node.attrs?.tone);
  return (
    <Tag
      key={turn}
      ref={(el: HTMLElement | null) => {
        if (el) box.current = el;
      }}
      data-line={path}
      data-placeholder={(editable && alone && placeholder) || undefined}
      className={cn(className, tone && "pg-tone")}
      style={tone && { background: `color-mix(in oklab, var(--cv-${tone}) 60%, var(--background))` }}
      suppressContentEditableWarning
    >
      {words}
      {!shown.length && <br />}
    </Tag>
  );
}

const Blocks = ({ of, path }: { of: PageNode; path: PagePath }) =>
  (of.content ?? []).map((node, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a block has no name of its own, only its place
    <Block key={`${i}${node.type}`} node={node} path={pathTo(path, i)} />
  ));

function Todo({ node, path }: { node: PageNode; path: PagePath }) {
  const { editable, change } = useSheet();
  const words = useWords().page;
  const done = !!node.attrs?.checked;
  return (
    <li data-done={done || undefined}>
      <label contentEditable={false}>
        <input
          type="checkbox"
          checked={done}
          disabled={!editable}
          aria-label={words.done(textOf(node.content?.[0]))}
          onChange={() => change(path, (n) => ({ ...n, attrs: { ...n.attrs, checked: !done } }))}
        />
      </label>
      <div className="min-w-0 flex-1">
        <Blocks of={node} path={path} />
      </div>
    </li>
  );
}

function Toggle({ node, path }: { node: PageNode; path: PagePath }) {
  const words = useWords().page;
  const id = useId();
  const [open, setOpen] = useState(!!node.attrs?.open);
  return (
    <div className="pg-toggle">
      <button
        type="button"
        contentEditable={false}
        aria-expanded={open}
        aria-label={open ? words.hide : words.show}
        aria-describedby={id}
        onClick={() => setOpen(!open)}
      />
      <div className="min-w-0 flex-1">
        {(node.content ?? []).map((part, i) =>
          part.type === "detailsSummary" ? (
            <div key={part.type} id={id}>
              <Line node={part} path={pathTo(path, i)} as="div" className="font-[550]" />
            </div>
          ) : (
            open && (
              <div key={part.type}>
                <Blocks of={part} path={pathTo(path, i)} />
              </div>
            )
          ),
        )}
      </div>
    </div>
  );
}

function Callout({ node, path }: { node: PageNode; path: PagePath }) {
  const { editable, change } = useSheet();
  const words = useWords();
  const tone = toneOf(node.attrs?.tone, "green");
  const icon = String(node.attrs?.emoji ?? "💡");
  const set = (attrs: PageNode["attrs"]) => change(path, (n) => ({ ...n, attrs: { ...n.attrs, ...attrs } }));
  const place = "grid h-[1.65em] w-6 place-items-center rounded-badge";
  return (
    <div>
      <div
        className="group/c relative my-3 flex gap-2.5 rounded-card px-3.5 py-3"
        style={{ background: `color-mix(in oklab, var(--cv-${tone}) 62%, var(--background))` }}
      >
        <span contentEditable={false}>
          {editable ? (
            <IconPicker value={icon} onPick={(emoji) => set({ emoji })}>
              <button
                type="button"
                aria-label={words.page.changeIcon}
                title={words.page.changeIcon}
                className={cn(place, "hover:bg-hover")}
              >
                <Glyph icon={icon} size={18} />
              </button>
            </IconPicker>
          ) : (
            <span className={place}>
              <Glyph icon={icon} size={18} />
            </span>
          )}
        </span>
        <div className="pg-tight min-w-0 flex-1">
          <Blocks of={node} path={path} />
        </div>
        {editable && (
          <span
            contentEditable={false}
            data-float=""
            className="absolute top-2 right-2 hidden gap-1 look-float rounded-full border-0 p-1 group-focus-within/c:flex group-hover/c:flex"
          >
            {pageTones.map((t) => (
              <button
                key={t}
                type="button"
                aria-label={words.page.background(words.tints[t])}
                title={words.page.background(words.tints[t])}
                aria-pressed={t === tone}
                onClick={() => set({ tone: t })}
                className="grid size-6 place-items-center rounded-full pointer-coarse:size-touch-min"
              >
                <span
                  className={cn(
                    "size-4 rounded-full border",
                    t === tone ? "border-foreground" : "border-transparent",
                  )}
                  style={{ background: `var(--cv-${t}-line)` }}
                />
              </button>
            ))}
          </span>
        )}
      </div>
    </div>
  );
}

const languages = [
  ["plaintext", "Plain text"],
  ["bash", "Shell"],
  ["c", "C"],
  ["cpp", "C++"],
  ["csharp", "C#"],
  ["css", "CSS"],
  ["diff", "Diff"],
  ["go", "Go"],
  ["graphql", "GraphQL"],
  ["java", "Java"],
  ["javascript", "JavaScript"],
  ["json", "JSON"],
  ["kotlin", "Kotlin"],
  ["markdown", "Markdown"],
  ["php", "PHP"],
  ["python", "Python"],
  ["ruby", "Ruby"],
  ["rust", "Rust"],
  ["scss", "SCSS"],
  ["sql", "SQL"],
  ["swift", "Swift"],
  ["typescript", "TypeScript"],
  ["xml", "XML"],
  ["yaml", "YAML"],
] as const;
function Code({ node, path }: { node: PageNode; path: PagePath }) {
  const { editable, change, onRun } = useSheet();
  const words = useWords();
  const code = textOf(node);
  const language = String(node.attrs?.language ?? "plaintext");
  const name = languages.find(([id]) => id === language)?.[1] ?? language;
  const [copied, setCopied] = useState(false);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);
  const copy = () => {
    void navigator.clipboard?.writeText(code);
    setCopied(true);
    clearTimeout(wait.current);
    wait.current = setTimeout(() => setCopied(false), 1400);
  };
  const small = "h-6 rounded-badge hover:bg-muted-hover pointer-coarse:min-h-touch-min";
  return (
    <div>
      <div contentEditable={false} className="relative my-3 overflow-hidden rounded-card bg-code">
        <div className="flex min-h-8 items-center gap-1 px-2 pt-1 text-meta text-muted-foreground">
          {editable ? (
            <LanguagePicker
              align="start"
              options={languages}
              value={language}
              onPick={(id) => change(path, (n) => ({ ...n, attrs: { ...n.attrs, language: id } }))}
              className="h-6 hover:bg-muted-hover pointer-coarse:min-h-touch-min"
            />
          ) : (
            <span className="px-2">{name}</span>
          )}
          <span className="flex-1" />
          {onRun && language === "bash" && (
            <button
              type="button"
              onClick={() => onRun(code)}
              className={cn(small, "flex items-center gap-1 px-2 text-accent-text")}
            >
              <Play size={12} aria-hidden="true" />
              {words.page.run}
            </button>
          )}
          <button
            type="button"
            aria-label={copied ? words.copied : words.copyThis(words.page.code.toLowerCase())}
            title={copied ? words.copied : words.copyThis(words.page.code.toLowerCase())}
            onClick={copy}
            className={cn(small, "grid w-6 place-items-center pointer-coarse:min-w-touch-min")}
          >
            {copied ? <Check size={13} className="text-accent-text" /> : <Copy size={13} />}
          </button>
        </div>
        <div
          role="group"
          aria-label={words.page.codeIn(name)}
          // A line that is too long scrolls sideways, and the keyboard has to reach it.
          tabIndex={editable ? undefined : 0}
          className="overflow-x-auto px-4 pt-1 pb-3.5 font-mono text-mono leading-[1.65]"
        >
          <div className="relative w-max min-w-full">
            <pre aria-hidden={editable || undefined} className="font-mono">
              <CodeWords code={code} language={language} />
              {/* A last line without a letter is still as tall as one. */}
              {(!code || code.endsWith("\n")) && "\u200b"}
            </pre>
            {editable && (
              <textarea
                value={code}
                onChange={(e) => {
                  const text = e.target.value;
                  change(path, (n) => ({ ...n, content: text ? [{ type: "text", text }] : [] }));
                }}
                aria-label={words.page.codeIn(name)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                wrap="off"
                className="pg-field absolute inset-x-0 -inset-y-0.5 h-[calc(100%+4px)] w-full resize-none overflow-hidden bg-transparent px-0 py-0.5 [font:inherit]"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Contents() {
  const { doc } = useSheet();
  const words = useWords().page;
  const nav = useRef<HTMLElement>(null);
  const heads = headingsOf(doc);
  const go = (path: PagePath) =>
    nav.current
      ?.closest(".pg-doc")
      ?.querySelector(`[data-line="${path}"]`)
      ?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  return (
    <div>
      <nav
        ref={nav}
        contentEditable={false}
        aria-label={words.contents}
        className="my-3 grid gap-0.5 rounded-card border border-border p-2"
      >
        {heads.map(({ path, level, text }) => (
          <button
            key={path}
            type="button"
            onClick={() => go(path)}
            className="truncate rounded-badge px-2 py-1 text-left text-muted-foreground hover:bg-hover hover:text-foreground pointer-coarse:min-h-touch-min"
            style={{ paddingLeft: 8 + (level - 1) * 18 }}
          >
            {text || words.noTitle}
          </button>
        ))}
        {!heads.length && <span className="px-2 py-1 text-muted-foreground">{words.noHeadings}</span>}
      </nav>
    </div>
  );
}

function Rows({ node, path }: { node: PageNode; path: PagePath }) {
  const { editable } = useSheet();
  const words = useWords();
  // Only to read, nothing in a wide table takes the keyboard, so the table itself does and scrolls.
  const reach = editable ? {} : { tabIndex: 0, role: "group", "aria-label": words.kinds.table };
  return (
    <div className="pg-table" {...reach}>
      <table>
        <tbody>
          {node.content?.map((row, r) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a row has only its place
            <tr key={r}>
              {row.content?.map((cell, c) => {
                const at = pathTo(pathTo(path, r), c);
                const head = cell.type === "tableHeader";
                const Cell = head ? "th" : "td";
                return (
                  <Cell
                    // biome-ignore lint/suspicious/noArrayIndexKey: a cell has only its place
                    key={c}
                    scope={head ? (r ? "row" : "col") : undefined}
                    colSpan={Number(cell.attrs?.colspan) || undefined}
                    rowSpan={Number(cell.attrs?.rowspan) || undefined}
                  >
                    <Blocks of={cell} path={at} />
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Block({ node, path }: { node: PageNode; path: PagePath }) {
  const { editable, change, picture, draw } = useSheet();
  const words = useWords().page;
  const { attrs = {} } = node;
  const inside = <Blocks of={node} path={path} />;
  const apart = (what: ReactNode) => <div contentEditable={false}>{what}</div>;
  switch (node.type) {
    case "paragraph":
      return <Line node={node} path={path} className="pg-p" />;
    case "heading":
      return (
        <Line node={node} path={path} as={`h${Math.min(3, Math.max(1, Number(attrs.level) || 1)) as 1}`} />
      );
    case "bulletList":
      return <ul className="pg-list">{inside}</ul>;
    case "orderedList":
      return (
        <ol start={Number(attrs.start) || undefined} className="pg-list">
          {inside}
        </ol>
      );
    case "listItem":
      return <li>{inside}</li>;
    case "taskList":
      return <ul className="pg-todos">{inside}</ul>;
    case "taskItem":
      return <Todo node={node} path={path} />;
    case "blockquote":
      return <blockquote>{inside}</blockquote>;
    case "callout":
      return <Callout node={node} path={path} />;
    case "columns":
      return <div className="pg-columns">{inside}</div>;
    case "column":
      return <div>{inside}</div>;
    case "table":
      return <Rows node={node} path={path} />;
    case "details":
      return <Toggle node={node} path={path} />;
    case "codeBlock":
      return <Code node={node} path={path} />;
    case "horizontalRule":
      return <hr contentEditable={false} />;
    case "toc":
      return <Contents />;
    case "image": {
      const src = String(attrs.src ?? "");
      return apart(
        <PagePicture
          src={picture ? picture(src) : src}
          alt={String(attrs.alt ?? "")}
          width={Number(attrs.width) || undefined}
          height={Number(attrs.height) || undefined}
        />,
      );
    }
    case "itemEmbed":
      return apart(
        <PageCard id={String(attrs.id)} onRemove={editable ? () => change(path, () => null) : undefined} />,
      );
    case "pageLink":
      return apart(<PageMention id={String(attrs.id)} />);
    default:
      return apart(draw?.(node) ?? <p className="my-2 text-ui text-muted-foreground">{words.unknown}</p>);
  }
}

const lineOf = (node: Node | null) =>
  (node instanceof Element ? node : node?.parentElement)?.closest("[data-line]");
/** Whether a change stays inside one line. Joining and splitting lines changes blocks, which the browser may not do by itself. */
function stays(event: InputEvent): boolean {
  if (event.inputType === "insertParagraph" || event.inputType === "insertFromDrop") return false;
  if (event.inputType.startsWith("history")) return true;
  const chosen = getSelection();
  const ranges: (AbstractRange | undefined)[] = event.getTargetRanges?.() ?? [];
  if (!ranges.length && chosen?.rangeCount) ranges.push(chosen.getRangeAt(0));
  return (
    ranges.length > 0 &&
    ranges.every((r) => {
      const line = r && lineOf(r.startContainer);
      return !!line && line === lineOf(r.endContainer);
    })
  );
}

const lastLine: PageNode = { type: "paragraph" };
/** A page to write in always ends with a line for words, also after a card or a table. It is kept once something is in it. */
function withLastLine(doc: PageDoc): PageDoc {
  const content = doc.content ?? [];
  return content.at(-1)?.type === "paragraph" ? doc : { ...doc, content: [...content, lastLine] };
}
const withoutLastLine = (doc: PageDoc): PageDoc =>
  doc.content?.at(-1) === lastLine ? { ...doc, content: doc.content.slice(0, -1) } : doc;

/** A page to write in: its blocks with their look. Words, ticks, colours and code are changed in place. */
export function PageEditor({
  doc,
  onChange,
  editable = true,
  placeholder,
  label,
  picture,
  talks,
  at,
  onTalk,
  onLink,
  onRun,
  draw,
  items,
  onOpen,
  team,
  onAsk,
  states,
  onState,
  className,
}: PageEditorProps) {
  const words = useWords().page;
  const root = useRef<HTMLDivElement>(null);
  // What was written shows at once, also where the page around it keeps nothing.
  const [seen, setSeen] = useState({ from: doc, now: doc });
  if (seen.from !== doc) setSeen({ from: doc, now: doc });
  const shown = seen.from === doc ? seen.now : doc;
  const now = editable ? withLastLine(shown) : shown;
  const latest = useRef({ now, onChange });
  latest.current = { now, onChange };
  const change: Sheet["change"] = (path, how) => {
    const next = withoutLastLine(changeAt(latest.current.now, path, how));
    latest.current.now = withLastLine(next);
    setSeen((was) => ({ ...was, now: next }));
    latest.current.onChange?.(next);
  };
  const changing = useRef(change);
  changing.current = change;

  useEffect(() => {
    const el = root.current;
    if (!el || !editable) return;
    const before = (e: InputEvent) => {
      if (e.target !== el) return;
      if (!stays(e)) return e.preventDefault();
      if (e.inputType !== "insertFromPaste") return;
      // Only the words, on one line.
      e.preventDefault();
      const text = e.dataTransfer?.getData("text/plain").replace(/\s*\n\s*/g, " ");
      if (text) document.execCommand("insertText", false, text);
    };
    const after = (e: Event) => {
      if (e.target !== el) return;
      const line = lineOf(getSelection()?.anchorNode ?? null);
      // Undoing can reach a line that the cursor isn't in.
      const back = (e as InputEvent).inputType?.startsWith("history");
      for (const one of back ? el.querySelectorAll("[data-line]") : line && el.contains(line) ? [line] : []) {
        const content = readLine(one);
        const says = JSON.stringify(content);
        const path = (one as HTMLElement).dataset.line ?? "";
        const was = written.get(one) ?? JSON.stringify(nodeAt(latest.current.now, path)?.content ?? []);
        if (was === says) continue;
        written.set(one, says);
        changing.current(path, ({ content: _, ...node }) => (content.length ? { ...node, content } : node));
      }
    };
    el.addEventListener("beforeinput", before);
    el.addEventListener("input", after);
    return () => {
      el.removeEventListener("beforeinput", before);
      el.removeEventListener("input", after);
    };
  }, [editable]);

  const writing = editable && {
    contentEditable: true,
    suppressContentEditableWarning: true,
    role: "textbox",
    "aria-multiline": true,
    "aria-label": label ?? words.words,
    tabIndex: 0,
    spellCheck: true,
  };
  return (
    <PageAroundContext.Provider value={{ items, onOpen, team, onAsk, states, onState }}>
      <SheetContext.Provider
        value={{
          doc: now,
          editable,
          change,
          placeholder: placeholder ?? words.placeholder,
          picture,
          talks,
          at,
          onTalk,
          onLink,
          onRun,
          draw,
        }}
      >
        <div
          ref={root}
          {...writing}
          className={cn("pg-doc pb-24 outline-none focus-visible:outline-none", className)}
        >
          <Blocks of={now} path="" />
        </div>
      </SheetContext.Provider>
    </PageAroundContext.Provider>
  );
}
