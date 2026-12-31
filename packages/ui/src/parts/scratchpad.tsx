import {
  ArrowDown,
  ArrowUp,
  Calculator,
  ChevronDown,
  ChevronRight,
  Columns2,
  Copy,
  CopyPlus,
  Download,
  Ellipsis,
  FileText,
  FoldVertical,
  GripVertical,
  KeyRound,
  ListChecks,
  type LucideIcon,
  PencilLine,
  Plus,
  SendHorizontal,
  SquareCode,
  Table2,
  Trash2,
  Type,
  UnfoldVertical,
} from "lucide-react";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { ContextMenu } from "#ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
} from "#ui/dropdown-menu";
import { isApplePlatform } from "#ui/kbd";
import {
  type CalcLine,
  CalcLines,
  LessonsButton,
  NumbersButton,
  type NumbersButtonProps,
  type ResultUse,
} from "./calc-lines";
import { IconButton, reveal } from "./icon-button";
import { IconPicker } from "./icon-picker";
import { ItemMark } from "./item-mark";
import { LanguagePicker } from "./language-picker";
import { PadChecks } from "./pad-checks";
import { type PadMark, PadWords } from "./pad-words";

export type PadKind = "text" | "code" | "checklist" | "calc";
export interface PadBlock {
  id: string;
  /** "text", "checklist" and "calc", or the id of a language, which makes it code. */
  language: string;
  text: string;
  name?: string;
  folded?: boolean;
  /** Long lines of code go on below. */
  wrap?: boolean;
  /** The colours of the code, by line. */
  marks?: readonly (readonly PadMark[])[];
  /** The language follows what is written, because nobody chose one. */
  auto?: boolean;
  /** The language was just recognised, so the way back shows. */
  recognised?: boolean;
  /** For a calculation: the worked-out lines, and the names from above. */
  lines?: readonly CalcLine[];
  names?: readonly string[];
  running?: boolean;
}
export interface PadTool {
  label: string;
  icon: ReactNode;
  onUse: () => void;
}

export interface ScratchpadProps {
  title: string;
  onTitle: (title: string) => void;
  /** Its own icon, if somebody gave it one. */
  icon?: string;
  onIcon: (icon?: string) => void;
  blocks: readonly PadBlock[];
  /** Pairs of id and name, with "text", "checklist" and "calc" among them. */
  languages: readonly (readonly [id: string, name: string])[];
  /** What the foot says. The size is finished: "597 B". */
  counts: { lines: number; words: number; size: string };
  /** Somebody can only read it. The words say what they may do: "You can read this, but not change it." */
  still?: string;

  onText: (id: string, text: string) => void;
  /** Takes a paste over by returning true, such as code that becomes a block of its own. */
  onPaste?: (id: string, text: string, from: number, to: number) => boolean;
  onLanguage: (id: string, language: string) => void;
  /** Turns a recognised block back into the words around it. */
  onBackToText?: (id: string) => void;
  onName: (id: string, name: string | undefined) => void;
  onFold: (ids: readonly string[], folded: boolean) => void;
  onWrap: (id: string, wrap: boolean) => void;
  onRunning: (id: string, running: boolean) => void;
  /** Puts a new empty block at a place. The typing goes into it as soon as it is there. */
  onAdd: (kind: PadKind, at: number) => void;
  onDuplicate: (id: string) => void;
  onMove: (id: string, to: number) => void;
  /** Deletes a block. The app offers to undo it. */
  onDelete: (id: string) => void;
  /** Null stands for the whole scratchpad. */
  onCopy: (id: string | null, how?: "spreadsheet") => void;
  onDownload: (id: string | null) => void;
  onCompare: (id: string | null) => void;
  onMakePage?: () => void;
  /** Undoes the last change of the whole scratchpad, or does it again. Left out: each block undoes its own words. */
  onStep?: (again: boolean) => void;
  onResult: (id: string, line: number, use: ResultUse) => void;
  numbers?: NumbersButtonProps;
  /** Something looks like a key. */
  secret?: { onKeep: () => void; onLeave: () => void };

  /** The lines of a block's menus. */
  tools: (block: PadBlock) => ReactNode;
  send: (block: PadBlock) => ReactNode;
  /** Questions for the assistant. Left out while there is none. */
  ask?: (block: PadBlock) => ReactNode;
  /** The one tool that fits what is inside, such as Format. */
  quick?: (block: PadBlock) => PadTool | undefined;
}

const starts: readonly [PadKind, LucideIcon][] = [
  ["text", Type],
  ["code", SquareCode],
  ["checklist", ListChecks],
  ["calc", Calculator],
];
export const padKind = (block: PadBlock): PadKind =>
  block.language === "text" || block.language === "checklist" || block.language === "calc"
    ? block.language
    : "code";
const bare = (text: string) => text.replace(/^\[[ x]\]\s?/gim, "");
const isEmpty = (block: PadBlock) => !bare(block.text).trim();
const small =
  "flex h-7 shrink-0 items-center gap-1.5 rounded-control px-2 text-meta text-muted-foreground hover:bg-hover hover:text-foreground";

/** Puts the typing at one end of a block. */
function enter(root: HTMLElement | null, id: string, end: "start" | "end"): boolean {
  const fields = root?.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>(
    `[data-block="${CSS.escape(id)}"] :is(textarea, input[type=text][aria-label])`,
  );
  const field = fields?.[end === "start" ? 0 : fields.length - 1];
  if (!field) return false;
  const at = end === "start" ? 0 : field.value.length;
  field.focus();
  field.setSelectionRange(at, at);
  return true;
}

/** Everything a block needs from the scratchpad it is in. */
interface Pad extends ScratchpadProps {
  /** The block whose name is being typed. */
  naming: string | null;
  setNaming: (id: string | null) => void;
  add: (kind: PadKind, at: number) => void;
  drop: (id: string) => void;
  twin: (id: string) => void;
  leave: (id: string, way: -1 | 1) => boolean;
}

/** A place for rough things: words, code, lists and sums in blocks under each other. */
export function Scratchpad(props: ScratchpadProps) {
  const { blocks, still, title, onFold, onStep } = props;
  const words = useWords();
  const says = words.pad;
  const root = useRef<HTMLDivElement>(null);
  const [naming, setNaming] = useState<string | null>(null);
  const one = blocks.length === 1 ? blocks[0] : undefined;
  const code = one && padKind(one) === "code";

  // A block that was asked for takes the typing as soon as it is drawn, so no key is lost.
  const known = useRef(new Set(blocks.map((b) => b.id)));
  const wanted = useRef(false);
  useLayoutEffect(() => {
    const fresh = blocks.find((b) => !known.current.has(b.id));
    known.current = new Set(blocks.map((b) => b.id));
    if (fresh && wanted.current) enter(root.current, fresh.id, "end");
    if (fresh) wanted.current = false;
  }, [blocks]);

  const pad: Pad = {
    ...props,
    naming,
    setNaming,
    add: (kind, at) => {
      wanted.current = true;
      props.onAdd(kind, at);
    },
    twin: (id) => {
      wanted.current = true;
      props.onDuplicate(id);
    },
    drop: (id) => {
      const k = blocks.findIndex((b) => b.id === id);
      const near = blocks[k - 1] ?? blocks[k + 1];
      if (near && !near.folded) enter(root.current, near.id, k ? "end" : "start");
      props.onDelete(id);
    },
    leave: (id, way) => {
      let k = blocks.findIndex((b) => b.id === id) + way;
      while (blocks[k]?.folded) k += way;
      const to = blocks[k];
      return to ? enter(root.current, to.id, way < 0 ? "end" : "start") : false;
    },
  };

  const keys = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (!onStep || still || e.altKey || !(isApplePlatform() ? e.metaKey : e.ctrlKey)) return;
    if (key !== "z" && !(key === "y" && !e.shiftKey)) return;
    if ((e.target as HTMLElement).closest("[data-own-undo], [role=dialog]")) return;
    e.preventDefault();
    e.stopPropagation();
    onStep(key === "y" || e.shiftKey);
  };

  const folded = !one && blocks.every((b) => b.folded);
  const whole: readonly [string, LucideIcon, () => void][] = [
    [
      folded ? says.unfoldAll : says.foldAll,
      folded ? UnfoldVertical : FoldVertical,
      () =>
        onFold(
          blocks.map((b) => b.id),
          !folded,
        ),
    ],
    [says.compareTwo, Columns2, () => props.onCompare(null)],
    [says.copyAll, Copy, () => props.onCopy(null)],
    [says.downloadAll, Download, () => props.onDownload(null)],
  ];
  const mark = <ItemMark item={{ type: "pad", icon: props.icon }} size={18} />;
  const { counts, secret, onMakePage } = props;

  return (
    <div ref={root} className="@container flex h-full flex-col text-ui" onKeyDownCapture={keys}>
      <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-0.5 border-b border-border py-1.5 pr-3 pl-5 max-md:pl-4">
        {still ? (
          <>
            {mark}
            <div className="mr-2 ml-2 min-w-40 flex-1">
              <h1 className="truncate text-body font-semibold">{title || says.untitled}</h1>
              <p role="status" className="text-meta text-muted-foreground">
                {still}
              </p>
            </div>
          </>
        ) : (
          <>
            <IconPicker
              value={props.icon}
              onPick={props.onIcon}
              onRemove={props.icon ? () => props.onIcon(undefined) : undefined}
            >
              <button
                type="button"
                aria-label={says.changeIcon}
                title={says.changeIcon}
                className="-ml-1.5 grid size-7.5 shrink-0 place-items-center rounded-control transition-colors hover:bg-hover data-popup-open:bg-hover"
              >
                {mark}
              </button>
            </IconPicker>
            <input
              value={title}
              data-own-undo=""
              onChange={(e) => props.onTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== "ArrowDown") return;
                e.preventDefault();
                if (blocks[0]) enter(root.current, blocks[0].id, "start");
              }}
              placeholder={says.untitled}
              aria-label={says.title}
              className="mr-2 ml-1 h-8 min-w-40 flex-1 bg-transparent text-body font-semibold outline-none placeholder:text-placeholder focus-visible:outline-none"
            />
          </>
        )}
        {props.numbers && !still && blocks.some((b) => b.language === "calc") && (
          <NumbersButton {...props.numbers} />
        )}
        {one ? (
          <Controls pad={pad} block={one} k={0} />
        ) : (
          <>
            <span className="flex items-center gap-0.5 @max-[640px]:hidden">
              {whole.map(([name, Icon, run]) => (
                <IconButton key={name} label={name} onClick={run}>
                  <Icon size={15} />
                </IconButton>
              ))}
              {onMakePage && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="ml-1"
                  startIcon={<FileText size={13} />}
                  onClick={onMakePage}
                >
                  {says.makePage}
                </Button>
              )}
            </span>
            <span className="@min-[641px]:hidden">
              <DropdownMenu
                align="end"
                trigger={
                  <button
                    type="button"
                    aria-label={says.moreAll}
                    className="grid size-7 place-items-center rounded-control text-muted-foreground hover:bg-hover pointer-coarse:size-11"
                  >
                    <Ellipsis size={16} />
                  </button>
                }
              >
                {onMakePage && (
                  <DropdownMenuItem icon={<FileText size={15} />} onClick={onMakePage}>
                    {says.makePage}
                  </DropdownMenuItem>
                )}
                {whole.map(([name, Icon, run]) => (
                  <DropdownMenuItem key={name} icon={<Icon size={15} />} onClick={run}>
                    {name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenu>
            </span>
          </>
        )}
      </div>
      {secret && !still && (
        <div
          role="status"
          className="mg-fade flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 bg-marigold-subtle px-5 py-2 text-marigold-text"
        >
          <KeyRound size={15} />
          {says.looksLikeKey}
          <Button size="sm" variant="outline" onClick={secret.onKeep}>
            {says.toVault}
          </Button>
          <button
            type="button"
            onClick={secret.onLeave}
            className="rounded-control text-meta underline underline-offset-2"
          >
            {says.leaveIt}
          </button>
        </div>
      )}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a press on the empty room goes on in the last block */}
      <div
        className="min-h-0 flex-1 overflow-y-auto"
        onMouseDown={(e) => {
          const to = e.target as HTMLElement;
          const last = blocks.at(-1);
          if ((to !== e.currentTarget && to.dataset.empty === undefined) || !last || last.folded) return;
          e.preventDefault();
          enter(root.current, last.id, "end");
        }}
      >
        <div
          data-empty=""
          className={cn(
            "mx-auto min-h-full px-6 pt-3 pb-24 max-md:px-2",
            one ? cn("mg-one", code ? "px-2" : "max-w-3xl") : "max-w-[900px]",
          )}
        >
          {one ? (
            <div data-block={one.id}>
              <Body pad={pad} block={one} k={0} />
            </div>
          ) : (
            <Blocks pad={pad} />
          )}
          {!still && (
            <div
              className={cn(
                "mt-3 flex flex-wrap items-center gap-0.5 text-meta text-muted-foreground",
                code ? "pl-2" : "pl-1",
              )}
            >
              <Plus size={13} className="mr-1 ml-1.5" aria-hidden="true" />
              {starts.map(([kind, Icon]) => (
                <button
                  key={kind}
                  type="button"
                  aria-label={says.add(says.kinds[kind])}
                  onClick={() => pad.add(kind, blocks.length)}
                  className={cn(small, "pointer-coarse:h-11")}
                >
                  <Icon size={13} />
                  {says.kinds[kind]}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <footer className="flex h-7 shrink-0 items-center gap-4 border-t border-border px-5 text-tiny text-muted-foreground tabular-nums">
        {!one && <span>{says.blocks(blocks.length)}</span>}
        <span>{says.lines(counts.lines)}</span>
        <span>{says.words(counts.words)}</span>
        <span>{counts.size}</span>
        {!still && <span className="ml-auto max-md:hidden">{says.addsBlock(isApplePlatform())}</span>}
      </footer>
    </div>
  );
}

interface BlockProps {
  pad: Pad;
  block: PadBlock;
  /** Its place among the blocks. */
  k: number;
}

/** What is inside a block. */
function Body({ pad, block, k }: BlockProps) {
  const says = useWords().pad;
  const { id, text, name } = block;
  const kind = padKind(block);
  const language = pad.languages.find(([l]) => l === block.language)?.[1] ?? block.language;
  const moves = {
    onLeave: (way: -1 | 1) => pad.leave(id, way),
    onErase: () => {
      if (!isEmpty(block) || pad.still) return false;
      if (pad.blocks.length > 1) pad.drop(id);
      else if (kind !== "text") pad.onLanguage(id, "text");
      else return false;
      return true;
    },
    onNext: () => {
      if (pad.still) return false;
      pad.add(kind === "text" ? "code" : kind, k + 1);
      return true;
    },
  };
  const common = {
    text,
    still: Boolean(pad.still),
    onText: (next: string) => pad.onText(id, next),
    ...moves,
  };
  if (kind === "checklist") return <PadChecks {...common} />;
  if (kind === "calc")
    return (
      <CalcLines
        {...common}
        lines={block.lines ?? []}
        names={block.names}
        running={block.running}
        label={name}
        onResult={(line, use) => pad.onResult(id, line, use)}
      />
    );
  if (kind === "code")
    return (
      <PadWords
        {...common}
        mode="code"
        marks={block.marks}
        wrap={block.wrap}
        label={name || language}
        hint={block.auto ? says.codeHint : undefined}
      />
    );
  return (
    <PadWords
      {...common}
      mode="text"
      label={name || language}
      hint={pad.blocks.length === 1 ? says.firstHint : says.textHint}
      onPaste={pad.onPaste && ((came, from, to) => pad.onPaste?.(id, came, from, to) ?? false)}
    />
  );
}

function MoreItems({ pad, block, k }: BlockProps) {
  const says = useWords().pad;
  const { id } = block;
  const kind = padKind(block);
  const count = pad.blocks.length;
  const asks = pad.ask?.(block);
  return (
    <>
      {asks && (
        <>
          {asks}
          <DropdownMenuSeparator />
        </>
      )}
      {!pad.still && (
        <DropdownMenuSub label={says.tools} icon={<PencilLine size={15} />}>
          {pad.tools(block)}
        </DropdownMenuSub>
      )}
      <DropdownMenuSub label={says.send} icon={<SendHorizontal size={15} />}>
        {pad.send(block)}
      </DropdownMenuSub>
      <DropdownMenuItem icon={<Columns2 size={15} />} onClick={() => pad.onCompare(id)}>
        {says.compare}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem icon={<Copy size={15} />} onClick={() => pad.onCopy(id)}>
        {says.copy}
      </DropdownMenuItem>
      {kind === "calc" && (
        <DropdownMenuItem icon={<Table2 size={15} />} onClick={() => pad.onCopy(id, "spreadsheet")}>
          {says.copyRows}
        </DropdownMenuItem>
      )}
      <DropdownMenuItem icon={<Download size={15} />} onClick={() => pad.onDownload(id)}>
        {says.download}
      </DropdownMenuItem>
      {!pad.still && (
        <>
          <DropdownMenuItem icon={<CopyPlus size={15} />} onClick={() => pad.twin(id)}>
            {says.duplicate}
          </DropdownMenuItem>
          {kind === "code" && (
            <DropdownMenuCheckboxItem
              checked={Boolean(block.wrap)}
              onCheckedChange={(on) => pad.onWrap(id, on)}
            >
              {says.wrap}
            </DropdownMenuCheckboxItem>
          )}
          {kind === "calc" && (
            <DropdownMenuCheckboxItem
              checked={Boolean(block.running)}
              onCheckedChange={(on) => pad.onRunning(id, on)}
            >
              {says.running}
            </DropdownMenuCheckboxItem>
          )}
          {count > 1 && (
            <>
              <DropdownMenuSeparator />
              {/* The menu gives the focus back first. */}
              <DropdownMenuItem
                icon={<PencilLine size={15} />}
                onClick={() => setTimeout(() => pad.setNaming(id), 60)}
              >
                {block.name ? says.rename : says.nameIt}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<ArrowUp size={15} />}
                disabled={!k}
                onClick={() => pad.onMove(id, k - 1)}
              >
                {says.up}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<ArrowDown size={15} />}
                disabled={k === count - 1}
                onClick={() => pad.onMove(id, k + 1)}
              >
                {says.down}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                icon={<Trash2 size={15} />}
                variant="destructive"
                onClick={() => pad.drop(id)}
              >
                {says.delete}
              </DropdownMenuItem>
            </>
          )}
        </>
      )}
    </>
  );
}

/** The language, the tools and the rest. In the bar at the top when there is one block, and above each block when there are more. */
function Controls({ pad, block, k, quiet }: BlockProps & { quiet?: string }) {
  const says = useWords().pad;
  const { id } = block;
  const align = pad.blocks.length > 1 ? "start" : "end";
  const still = Boolean(pad.still);
  const quick = still ? undefined : pad.quick?.(block);
  return (
    <>
      {still ? (
        <span className="shrink-0 px-2 text-meta text-muted-foreground">
          {pad.languages.find(([l]) => l === block.language)?.[1]}
        </span>
      ) : (
        <LanguagePicker
          options={pad.languages}
          value={block.language}
          onPick={(language) => pad.onLanguage(id, language)}
          align={align}
          className="shrink-0"
        />
      )}
      {block.recognised && !still && (
        <span role="status" className="mg-fade flex shrink-0 items-center gap-1 text-meta text-accent-text">
          {says.recognised}
          <button
            type="button"
            onClick={() => pad.onBackToText?.(id)}
            className="rounded-control px-1.5 py-0.5 text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            {says.backToText}
          </button>
        </span>
      )}
      {quick && (
        <button
          type="button"
          onClick={quick.onUse}
          className={cn(small, "text-accent-text hover:text-accent-text")}
        >
          {quick.icon}
          {quick.label}
        </button>
      )}
      {block.language === "calc" && !still && (
        <LessonsButton
          align={align}
          onAdd={(line) => {
            const was = block.text.replace(/\n*$/, "");
            pad.onText(id, `${was}${was.trim() ? "\n" : ""}${line}\n`);
          }}
        />
      )}
      <span className={cn("flex items-center gap-0.5", quiet)}>
        {!still && (
          <DropdownMenu
            align="end"
            trigger={
              <button type="button" className={cn(small, "@max-[640px]:hidden")}>
                {says.tools}
                <ChevronDown size={12} />
              </button>
            }
          >
            {pad.tools(block)}
          </DropdownMenu>
        )}
        <DropdownMenu
          align="end"
          trigger={
            <button type="button" className={cn(small, "@max-[640px]:hidden")}>
              {says.send}
              <ChevronDown size={12} />
            </button>
          }
        >
          {pad.send(block)}
        </DropdownMenu>
        <IconButton label={says.copy} onClick={() => pad.onCopy(id)}>
          <Copy size={14} />
        </IconButton>
        <DropdownMenu
          align="end"
          trigger={
            <button
              type="button"
              aria-label={says.more}
              title={says.more}
              className="grid size-7 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-hover hover:text-foreground"
            >
              <Ellipsis size={15} />
            </button>
          }
        >
          <MoreItems pad={pad} block={block} k={k} />
        </DropdownMenu>
      </span>
    </>
  );
}

/** How far blocks stand apart. */
const gap = 12;
interface Drag {
  id: string;
  from: number;
  to: number;
  by: number;
  tall: number;
}
/** The blocks under each other, which can be dragged into another order. */
function Blocks({ pad }: { pad: Pad }) {
  const { blocks, still, onMove } = pad;
  const list = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  const grab = (e: PointerEvent<HTMLButtonElement>, id: string, from: number) => {
    if (e.button) return;
    const { pointerId, clientY: start } = e;
    const grip: HTMLElement = e.currentTarget;
    const boxes = [...(list.current?.querySelectorAll<HTMLElement>(":scope > div > [data-drag]") ?? [])].map(
      (el) => el.getBoundingClientRect(),
    );
    const own = boxes[from];
    if (!own) return;
    grip.setPointerCapture(pointerId);
    let now: Drag | null = null;
    const stop = new AbortController();
    const on = { signal: stop.signal };
    const end = (drop: boolean) => {
      stop.abort();
      setDrag(null);
      if (drop && now && now.to !== from) onMove(id, now.to);
    };
    grip.addEventListener(
      "pointermove",
      (move) => {
        const by = move.clientY - start;
        if (!now && Math.abs(by) < 5) return;
        const middle = own.top + own.height / 2 + by;
        const to = boxes.filter((box, i) => i !== from && box.top + box.height / 2 < middle).length;
        now = { id, from, to, by, tall: own.height + gap };
        setDrag(now);
      },
      on,
    );
    grip.addEventListener("pointerup", () => end(true), on);
    grip.addEventListener("pointercancel", () => end(false), on);
    window.addEventListener("keydown", (key) => key.key === "Escape" && end(false), on);
  };
  /** How far a block gives way to the one that is dragged. */
  const shift = (k: number) => {
    if (!drag) return 0;
    if (k === drag.from) return drag.by;
    if (k > drag.from && k <= drag.to) return -drag.tall;
    return k < drag.from && k >= drag.to ? drag.tall : 0;
  };

  return (
    <div ref={list}>
      {blocks.map((block, k) => (
        <div key={block.id}>
          {k > 0 && (still ? <div className="h-3" /> : <Gap onAdd={(kind) => pad.add(kind, k)} />)}
          <Block
            pad={pad}
            block={block}
            k={k}
            by={shift(k)}
            dragging={drag ? drag.from === k : undefined}
            onGrab={(e) => grab(e, block.id, k)}
          />
        </div>
      ))}
    </div>
  );
}

interface BlockFrameProps extends BlockProps {
  /** How far it stands from its place while something is dragged, in px. */
  by: number;
  /** True for the one that is dragged, false for the others, and nothing while all rest. */
  dragging?: boolean;
  onGrab: (e: PointerEvent<HTMLButtonElement>) => void;
}
function Block({ pad, block, k, by, dragging, onGrab }: BlockFrameProps) {
  const says = useWords().pad;
  const { id, name, folded } = block;
  const count = pad.blocks.length;
  const kind = padKind(block);
  const language = pad.languages.find(([l]) => l === block.language)?.[1] ?? block.language;
  const rows = block.text.replace(/\n$/, "").split("\n");
  const fold = (on: boolean) => pad.onFold([id], on);
  const grip = useRef<HTMLButtonElement>(null);
  // Moved with the keys, the grip is drawn somewhere else and still has the focus.
  const moved = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new place is what it waits for
  useLayoutEffect(() => {
    if (moved.current) grip.current?.focus();
    moved.current = false;
  }, [k]);
  return (
    <ContextMenu items={<MoreItems pad={pad} block={block} k={k} />} className="block">
      <section
        data-block={id}
        data-drag=""
        aria-label={says.blockOf(name ?? language, k + 1, count)}
        style={by ? { transform: `translate3d(0,${Math.round(by)}px,0)` } : undefined}
        className={cn(
          "group/card relative rounded-card border transition-[border-color,box-shadow] duration-fast",
          kind === "text" && !folded
            ? "border-transparent focus-within:border-border hover:border-border"
            : "border-border bg-surface focus-within:border-input-hover",
          dragging === false && "transition-transform",
          dragging && "z-10 border-border bg-surface shadow-overlay",
        )}
      >
        <header className="flex h-9 items-center gap-0.5 px-1.5">
          {!pad.still && (
            <button
              ref={grip}
              type="button"
              aria-label={says.drag}
              title={says.dragHint}
              onPointerDown={onGrab}
              onKeyDown={(e) => {
                const to = k + ({ ArrowUp: -1, ArrowDown: 1 }[e.key] ?? 0);
                if (to === k) return;
                e.preventDefault();
                if (to < 0 || to >= count) return;
                moved.current = true;
                pad.onMove(id, to);
              }}
              className={cn(
                "absolute top-1 -left-5.5 grid h-7 w-5 cursor-grab touch-none place-items-center rounded-badge text-faint-foreground hover:bg-hover hover:text-foreground active:cursor-grabbing max-md:hidden",
                reveal("card"),
              )}
            >
              <GripVertical size={14} />
            </button>
          )}
          <button
            type="button"
            aria-expanded={!folded}
            aria-label={folded ? says.unfold : says.fold}
            title={folded ? says.unfold : says.fold}
            onClick={() => fold(!folded)}
            className="grid size-7 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-hover hover:text-foreground"
          >
            <ChevronRight
              size={14}
              className={cn("transition-transform duration-fast", !folded && "rotate-90")}
            />
          </button>
          {pad.naming === id ? (
            <input
              // biome-ignore lint/a11y/noAutofocus: somebody asked to type the name
              autoFocus
              data-own-undo=""
              defaultValue={name ?? ""}
              placeholder={says.blockName}
              aria-label={says.nameOfBlock}
              onBlur={(e) => {
                const next = e.target.value.trim() || undefined;
                if (next !== name) pad.onName(id, next);
                pad.setNaming(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") e.currentTarget.value = name ?? "";
                if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
              }}
              className="h-7 w-52 min-w-0 rounded-control bg-hover px-2 text-ui font-medium outline-none placeholder:text-placeholder focus-visible:outline-none"
            />
          ) : (
            name && (
              <button
                type="button"
                onDoubleClick={() => !pad.still && pad.setNaming(id)}
                onClick={() => folded && fold(false)}
                title={pad.still ? undefined : says.renameHint}
                className="min-w-0 truncate rounded-control px-1 text-left text-ui font-medium"
              >
                {name}
              </button>
            )
          )}
          {folded ? (
            <>
              <button
                type="button"
                onClick={() => fold(false)}
                className="min-w-0 flex-1 truncate rounded-control px-1 text-left text-meta text-muted-foreground"
              >
                <span className={cn(kind === "code" && "font-mono")}>
                  {bare(rows.find((line) => line.trim()) ?? says.empty).slice(0, 120)}
                </span>
              </button>
              <span className="shrink-0 px-2 text-meta text-muted-foreground">
                {language}, {says.lines(rows.length)}
              </span>
            </>
          ) : (
            <Controls pad={pad} block={block} k={k} quiet={cn("ml-auto", reveal("card"))} />
          )}
        </header>
        {!folded && <Body pad={pad} block={block} k={k} />}
      </section>
    </ContextMenu>
  );
}

/** The plus between two blocks. It takes no room until the pointer is near it. */
function Gap({ onAdd }: { onAdd: (kind: PadKind) => void }) {
  const says = useWords().pad;
  return (
    <div className="group/row relative h-3">
      <span
        className={cn(
          "absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 items-center pointer-coarse:hidden",
          reveal("row"),
        )}
      >
        <span className="h-px flex-1 bg-border" />
        <DropdownMenu
          align="start"
          trigger={
            <button
              type="button"
              aria-label={says.addHere}
              title={says.addHere}
              className="mx-1 grid size-5 place-items-center rounded-full border border-border bg-background text-muted-foreground hover:border-input-hover hover:text-foreground"
            >
              <Plus size={12} />
            </button>
          }
        >
          {starts.map(([kind, Icon]) => (
            <DropdownMenuItem key={kind} icon={<Icon size={15} />} onClick={() => onAdd(kind)}>
              {says.kinds[kind]}
            </DropdownMenuItem>
          ))}
        </DropdownMenu>
        <span className="h-px flex-1 bg-border" />
      </span>
    </div>
  );
}
