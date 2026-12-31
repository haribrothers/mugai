import {
  ChevronDown,
  Columns2,
  Copy,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  SquareTerminal,
  Trash2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { tabKeys } from "#lib/keys";
import { move } from "#lib/motion";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { ContextMenu } from "#ui/context-menu";
import { DropdownMenu, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator } from "#ui/dropdown-menu";
import { Glyph } from "./glyph";
import { IconButton, reveal } from "./icon-button";
import { TerminalAsk, type TerminalAskProps, TerminalFolder, type TerminalFolderProps } from "./terminal-ask";
import { TerminalTasks, type TerminalTasksProps } from "./terminal-tasks";

/** A stretch of a line: words, words in a colour, the name of an item, or something that can be done. */
export type TerminalPart =
  | string
  | { text: string; ink: "path" | "arrow" | "dim" | "text" | "strong" }
  | { text: string; item: string }
  | { text: string; act: string; icon?: "copy" };
export interface TerminalLine {
  id: string;
  /** What was typed, what came back, and whether that is good, bad or only a remark. */
  kind: "in" | "out" | "ok" | "bad" | "dim";
  parts: readonly TerminalPart[];
  /** The first part stands in a column this wide, in px, so that lines line up. */
  column?: number;
}
export interface TerminalSession {
  id: string;
  name: string;
  /** The project's icon. */
  icon?: string;
  /** Where it is, in front of the arrow: "Ordering app/Credentials". */
  path: string;
  lines: readonly TerminalLine[];
  /** What was typed before, the newest first. */
  past?: readonly string[];
  /** A command runs. */
  busy?: boolean;
  /** Something wants to run and needs a yes first. */
  ask?: Omit<TerminalAskProps, "onAnswer" | "onOpen">;
  /** Its project has no folder yet. */
  folder?: TerminalFolderProps;
  /** Something above the lines, such as what works without a shell. */
  note?: ReactNode;
}

interface ScreenActs {
  onRun: (session: string, command: string) => void;
  onClear: (session: string) => void;
  /** What Tab makes of the words so far. */
  complete?: (session: string, typed: string) => string | undefined;
  /** The typing is in this terminal. */
  onActive: (session: string) => void;
  onAnswer: (session: string, answer: Parameters<TerminalAskProps["onAnswer"]>[0]) => void;
  /** Somebody pressed what a line offers, such as "Carry on from 2". */
  onAct: (session: string, line: string, act: string) => void;
  /** Opens an item of the workspace. */
  onOpen: (item: string) => void;
}
export interface TerminalProps extends ScreenActs {
  sessions: readonly TerminalSession[];
  active: string;
  /** The one at the right, when there are two side by side. */
  beside?: string;
  tab: "terminal" | "tasks";
  onTab: (tab: "terminal" | "tasks") => void;
  /** Where a new terminal can open. */
  projects: readonly { id: string; name: string; icon: string }[];
  /** A new terminal: in a project, in the workspace (null), or where the last one is (left out). */
  onNew: (project?: string | null) => void;
  /** Opens a second one beside a terminal. */
  onSplit: (session: string) => void;
  onClose: (session: string) => void;
  onRename: (session: string, name: string) => void;
  /** Left out while no project is open. */
  tasks?: TerminalTasksProps;
  /** As a panel under the page: fills the window, and hides. Left out on a page of its own. */
  panel?: { full: boolean; onFull: (full: boolean) => void; onHide: () => void };
  /** The typing goes into it when it opens. */
  autoFocus?: boolean;
}

const kinds = {
  in: "mt-1",
  out: "whitespace-pre-wrap",
  ok: "text-(--term-ok)",
  bad: "text-(--term-bad)",
  dim: "text-(--term-dim)",
} as const;
const inks = {
  path: "text-(--term-path)",
  arrow: "text-marigold-text",
  dim: "text-(--term-dim)",
  text: "text-(--term-text)",
  strong: "font-bold",
} as const;

function Part({
  part,
  line,
  session,
  acts,
}: {
  part: TerminalPart;
  line: string;
  session: string;
  acts: ScreenActs;
}) {
  if (typeof part === "string") return part;
  if ("ink" in part) return <span className={inks[part.ink]}>{part.text}</span>;
  if ("item" in part)
    return (
      <button
        type="button"
        onClick={() => acts.onOpen(part.item)}
        className="text-left text-(--term-link) underline decoration-dotted underline-offset-3 hover:decoration-solid"
      >
        {part.text}
      </button>
    );
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        acts.onAct(session, line, part.act);
      }}
      className="reach text-left text-(--term-link) underline underline-offset-3"
    >
      {part.icon && <Copy size={12} className="mr-1 inline" />}
      {part.text}
    </button>
  );
}

function Screen({
  session,
  focused,
  acts,
}: {
  session: TerminalSession;
  focused: boolean;
  acts: ScreenActs;
}) {
  const words = useWords().terminal;
  const { id, lines, past = [], busy, ask, folder, note } = session;
  const [typed, setTyped] = useState("");
  /** Which earlier command stands in the line, or -1 for none. */
  const back = useRef(-1);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const top = Boolean(folder || (note && !past.length));
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new line or a question scrolls to the end
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = top ? 0 : box.current.scrollHeight;
  }, [lines, ask, top]);
  useEffect(() => {
    if (focused && !busy && !ask) field.current?.focus({ preventScroll: true });
  }, [focused, busy, ask]);

  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      back.current = clamp(back.current + (e.key === "ArrowUp" ? 1 : -1), -1, past.length - 1);
      setTyped(past[back.current] ?? "");
    }
    if (e.key === "Tab" && typed && !e.shiftKey) {
      const whole = acts.complete?.(id, typed);
      if (whole) {
        e.preventDefault();
        setTyped(whole);
      }
    }
    if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      acts.onClear(id);
    }
  };
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a press anywhere puts the typing in the line, which the keys reach by themselves
    <div
      ref={box}
      role="log"
      aria-label={session.name}
      // While nothing inside takes the focus, the arrows still scroll it.
      tabIndex={busy ? 0 : undefined}
      onClick={(e) => {
        const card = (e.target as HTMLElement).closest("[data-card]");
        if (!card && !getSelection()?.toString()) field.current?.focus();
      }}
      onFocus={() => acts.onActive(id)}
      className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-3 font-mono text-mono leading-[1.7] text-(--term-text) outline-offset-[-2px]"
    >
      {note}
      {folder && <TerminalFolder {...folder} />}
      {lines.map((line) => {
        const [first, ...rest] = line.parts;
        const draw = (part: TerminalPart, k: number) => (
          <Part key={k} part={part} line={line.id} session={id} acts={acts} />
        );
        return (
          <div key={line.id} className={cn("break-words", kinds[line.kind])}>
            {line.column && first !== undefined ? (
              <span className="grid" style={{ gridTemplateColumns: `${line.column}px minmax(0,1fr)` }}>
                <span className="text-(--term-dim)">{draw(first, 0)}</span>
                <span className="min-w-0">{rest.map(draw)}</span>
              </span>
            ) : (
              line.parts.map(draw)
            )}
          </div>
        );
      })}
      {ask ? (
        <TerminalAsk {...ask} onAnswer={(answer) => acts.onAnswer(id, answer)} onOpen={acts.onOpen} />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            back.current = -1;
            acts.onRun(id, typed);
            setTyped("");
          }}
          className="mt-1 flex items-center gap-2"
        >
          <span className="shrink-0 text-(--term-path)">{session.path}</span>
          <span className={cn("text-marigold-text", busy && "mg-working")}>❯</span>
          <input
            ref={field}
            value={typed}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            aria-label={words.commandIn(session.name)}
            disabled={busy}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={keys}
            className="min-w-0 flex-1 bg-transparent caret-(--marigold) outline-none focus-visible:outline-none"
          />
        </form>
      )}
    </div>
  );
}

/** A command line that knows the workspace, with the tasks of a project beside it. */
export function Terminal(props: TerminalProps) {
  const { sessions, active, beside, tab, onTab, projects, onNew, onSplit, tasks, panel, autoFocus } = props;
  const words = useWords().terminal;
  const now = sessions.find((s) => s.id === active) ?? sessions[0];
  const side = sessions.find((s) => s.id === beside && s.id !== now?.id);
  // At first the typing stays where it is. Once another terminal is chosen, or a command has ended, it goes there.
  const shown = `${now?.id} ${side?.id}`;
  const first = useRef(shown);
  const started = useRef(Boolean(autoFocus));
  if (first.current !== shown || sessions.some((s) => s.busy)) started.current = true;
  const typing = side ?? now;
  return (
    <div className="@container flex h-full flex-col bg-(--term-ground) text-ui">
      <header className="flex h-9 shrink-0 items-center gap-1 pr-2 pl-3">
        <div
          role="tablist"
          aria-label={words.panel}
          onKeyDown={tabKeys}
          className="flex h-full items-center gap-4"
        >
          {(["terminal", "tasks"] as const).map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={tab === name}
              tabIndex={tab === name ? 0 : -1}
              onClick={() => onTab(name)}
              className={cn(
                "relative h-full text-meta outline-offset-[-2px]",
                tab === name
                  ? "font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {words.tabs[name]}
            </button>
          ))}
        </div>
        <span className="flex-1" />
        <span className="flex items-center">
          <IconButton label={words.new} side="top" onClick={() => onNew()}>
            <Plus size={15} />
          </IconButton>
          <DropdownMenu
            align="end"
            className="min-w-52"
            trigger={
              <button
                type="button"
                aria-label={words.newIn}
                className="grid h-7 w-6 place-items-center rounded-control text-muted-foreground hover:bg-hover hover:text-foreground"
              >
                <ChevronDown size={12} />
              </button>
            }
          >
            <DropdownMenuGroup label={words.newInHead}>
              {projects.map(({ id, name, icon }) => (
                <DropdownMenuItem
                  key={id}
                  label={name}
                  icon={<Glyph icon={icon} size={15} />}
                  onClick={() => onNew(id)}
                >
                  {name}
                </DropdownMenuItem>
              ))}
              <DropdownMenuItem icon={<SquareTerminal size={15} />} onClick={() => onNew(null)}>
                {words.workspace}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenu>
        </span>
        <IconButton label={words.split} side="top" onClick={() => now && onSplit(now.id)}>
          <Columns2 size={14} />
        </IconButton>
        {panel && (
          <>
            <IconButton
              label={panel.full ? words.smaller : words.fill}
              side="top"
              onClick={() => panel.onFull(!panel.full)}
            >
              {panel.full ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </IconButton>
            <IconButton label={words.hide} shortcut="Ctrl+`" side="top" onClick={panel.onHide}>
              <X size={15} />
            </IconButton>
          </>
        )}
      </header>
      <div
        role="tabpanel"
        aria-label={words.tabs[tab]}
        className="flex min-h-0 flex-1 border-t border-border"
      >
        {tab === "tasks" ? (
          tasks ? (
            <TerminalTasks {...tasks} />
          ) : (
            <p className="flex-1 p-6 text-center text-muted-foreground">{words.noProject}</p>
          )
        ) : (
          <>
            {[now, side].map(
              (session, k) =>
                session && (
                  <div
                    key={session.id}
                    className={cn("flex min-w-0 flex-1", k > 0 && "border-l border-border")}
                  >
                    <Screen session={session} focused={started.current && session === typing} acts={props} />
                  </div>
                ),
            )}
            {sessions.length > 1 && (
              <nav
                aria-label={words.list}
                className="w-44 shrink-0 overflow-y-auto border-l border-border p-1.5 text-meta max-md:hidden"
              >
                {sessions.map((session) => (
                  <Row
                    {...props}
                    key={session.id}
                    session={session}
                    on={session === now || session === side}
                    beside={session === side}
                  />
                ))}
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}

interface RowProps extends Pick<TerminalProps, "onActive" | "onSplit" | "onClose" | "onRename"> {
  session: TerminalSession;
  on: boolean;
  beside: boolean;
}
function Row({ session, on, beside, onActive, onSplit, onClose, onRename }: RowProps) {
  const words = useWords().terminal;
  const { id, name, icon } = session;
  const [naming, setNaming] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  // The menu that started this gives the focus back as it closes, so the field waits for that.
  useEffect(() => {
    if (!naming) return;
    const wait = setTimeout(() => field.current?.select(), 90);
    return () => clearTimeout(wait);
  }, [naming]);
  const mark = icon ? <Glyph icon={icon} size={14} /> : <SquareTerminal size={14} className="shrink-0" />;
  return (
    <ContextMenu
      items={
        <>
          <DropdownMenuItem icon={<Pencil size={15} />} onClick={() => setNaming(true)}>
            {words.rename}
          </DropdownMenuItem>
          <DropdownMenuItem icon={<Columns2 size={15} />} onClick={() => onSplit(id)}>
            {words.split}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem icon={<Trash2 size={15} />} variant="destructive" onClick={() => onClose(id)}>
            {words.close}
          </DropdownMenuItem>
        </>
      }
      className={cn(
        "group/row flex h-7 items-center gap-2 rounded-control pr-1 pl-2",
        on ? "bg-nav-active" : "hover:bg-hover",
      )}
    >
      {naming ? (
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {mark}
          <input
            ref={field}
            defaultValue={name}
            aria-label={words.name}
            onBlur={(e) => {
              const next = e.target.value.trim();
              if (next && next !== name) onRename(id, next);
              setNaming(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") e.currentTarget.value = name;
              if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
            }}
            className="-ml-1 h-6 min-w-0 flex-1 rounded-badge bg-surface px-1 text-foreground outline-2 outline-ring focus-visible:outline-2"
          />
        </span>
      ) : (
        <button
          type="button"
          aria-pressed={on}
          onClick={() => onActive(id)}
          onDoubleClick={() => setNaming(true)}
          className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-badge text-left"
        >
          {mark}
          <span className={cn("truncate", beside && "italic")}>{name}</span>
        </button>
      )}
      <span className={reveal("row")}>
        <button
          type="button"
          aria-label={words.closeThis(name)}
          title={words.close}
          onClick={() => onClose(id)}
          className="grid size-5 place-items-center rounded-badge text-muted-foreground hover:bg-muted-hover hover:text-foreground"
        >
          <X size={12} />
        </button>
      </span>
    </ContextMenu>
  );
}

const least = 120;
const free = 160;
export interface TerminalDockProps {
  open: boolean;
  /** In px. At first 280. */
  height: number;
  onHeight: (height: number) => void;
  /** It fills the window. */
  full?: boolean;
  /** The terminal. */
  children: ReactNode;
  className?: string;
}
/** The panel under the page. Its upper edge drags, or moves with the arrows. */
export function TerminalDock({ open, height, onHeight, full, children, className }: TerminalDockProps) {
  const words = useWords().terminal;
  const [pulling, setPulling] = useState(false);
  const fit = (to: number) => Math.min(window.innerHeight - free, Math.max(least, to));
  const pull = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const edge: HTMLElement = e.currentTarget;
    const from = e.clientY + height;
    const stop = new AbortController();
    const on = { signal: stop.signal };
    const end = () => {
      stop.abort();
      setPulling(false);
    };
    edge.setPointerCapture(e.pointerId);
    edge.addEventListener("pointermove", (to) => onHeight(fit(from - to.clientY)), on);
    edge.addEventListener("pointerup", end, on);
    edge.addEventListener("pointercancel", end, on);
    setPulling(true);
  };
  const tall = full ? "100%" : height;
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.section
          aria-label={words.tabs.terminal}
          initial={{ height: 0 }}
          animate={{ height: tall }}
          exit={{ height: 0 }}
          transition={pulling ? { duration: 0 } : move.base}
          className={cn("ring-in relative shrink-0 overflow-hidden", full && "shrink", className)}
        >
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label={words.height}
            aria-valuenow={Math.round(height)}
            aria-valuemin={least}
            tabIndex={0}
            onPointerDown={pull}
            onKeyDown={(e) => {
              const by = { ArrowUp: 24, ArrowDown: -24 }[e.key];
              if (!by) return;
              e.preventDefault();
              onHeight(fit(height + by));
            }}
            className="absolute inset-x-0 top-0 z-10 h-1.5 cursor-ns-resize touch-none transition-colors hover:bg-ring focus-visible:bg-ring focus-visible:outline-none"
          />
          <div style={{ height: tall }}>{children}</div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
