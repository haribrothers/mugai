import {
  type ChangeEvent,
  Children,
  Fragment,
  isValidElement,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { tv } from "#lib/tv";
import { useWords } from "#lib/words";
import { Dialog, DialogContent, DialogTitle } from "#ui/dialog";
import { Icon } from "#ui/icon";
import { Kbd } from "#ui/kbd";

/**
 * The surface every overlay shares (menus, popovers, select and picker popups, dialogs, sheets,
 * toasts): border, fill, shadow and blur from the --overlay-* tokens, which fall back to the
 * surface tokens and then to the Flat values. Corners are set with it, since a few overlays round
 * only some of theirs.
 */
const overlaySurface =
  "border-[length:var(--overlay-border-width,var(--border-width-surface,1px))] border-[color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] bg-[var(--overlay-bg,var(--popover))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--overlay-filter,none)]";

/** An overlay's corners: --overlay-radius, then the overlay radius. */
const overlayRadius = "rounded-[var(--overlay-radius,var(--radius-overlay))]";

export const commandPaletteStyles = tv({
  slots: {
    // The dialog's window, 560 px wide and near the top of the screen so results have room to grow
    // downwards. The panel inside draws the surface, so the window itself stays bare.
    popup:
      "top-[15vh]! max-w-140! translate-y-0! gap-0! border-0! bg-transparent! p-0! shadow-none! backdrop-filter-none!",
    panel: [
      "flex w-full max-w-140 flex-col overflow-hidden text-foreground text-sm",
      overlayRadius,
      overlaySurface,
    ],
    inputRow:
      "flex h-12 shrink-0 items-center gap-2 border-border border-b px-3 text-muted-foreground [&_svg]:size-icon-md [&_svg]:shrink-0",
    input:
      "h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-placeholder sm:text-sm",
    // At most eight items show; the rest scroll. The palette measures the exact height.
    list: "relative max-h-80 overflow-y-auto overscroll-contain p-1 outline-none empty:hidden",
    group: "flex flex-col",
    heading: "flex h-7 items-center px-2 text-muted-foreground text-xs",
    item: [
      "flex h-9 cursor-pointer select-none items-center gap-2 rounded-badge px-2 text-foreground",
      "aria-selected:bg-hover aria-disabled:cursor-default aria-disabled:text-faint-foreground",
      "[&_svg]:size-icon-md [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
      "max-sm:min-h-touch-min",
    ],
    itemLabel: "min-w-0 flex-1 truncate",
    shortcut: "ms-auto flex shrink-0 items-center",
    empty: "flex flex-col items-center gap-1 px-4 py-8 text-center",
    emptyTitle: "font-medium text-foreground",
    emptyHint: "text-muted-foreground text-xs",
    footer:
      "flex shrink-0 items-center gap-4 border-border border-t px-3 py-2 text-muted-foreground text-xs",
    hint: "flex items-center gap-1",
    status: "sr-only",
  },
});

export interface CommandPaletteProps {
  /** Open or closed, when you control it. The dialog variant only. */
  open?: boolean;
  /** Open at first, when the palette keeps its own state. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shown in the empty search field. */
  placeholder?: string;
  /** Shown when nothing matches. In a string, `{query}` becomes the typed text. */
  emptyMessage?: ReactNode;
  /** The second, quieter line under the empty message. */
  emptyHint?: ReactNode;
  /** "dialog" floats over the page and opens with Cmd/Ctrl + K; "inline" sits in the page. */
  variant?: "dialog" | "inline";
  /** Cmd/Ctrl + K opens and closes the dialog. Default true. */
  shortcut?: boolean;
  /** Text in the search field at first. */
  defaultQuery?: string;
  /** Names the search field. */
  "aria-label"?: string;
  className?: string;
  /** CommandGroup and CommandItem elements, directly or inside fragments. */
  children?: ReactNode;
}

export interface CommandGroupProps {
  /** The group's heading, such as "Pages" or "Actions". */
  heading: string;
  /** CommandItem elements, directly or inside fragments. */
  children?: ReactNode;
}

export interface CommandItemProps {
  /** The text the search matches. Defaults to the label's text. */
  value?: string;
  /** More words the search matches, such as "dark" and "light" for "Toggle theme". */
  keywords?: string[];
  icon?: ReactNode;
  /** The command's own shortcut, shown at the end: "⌘⇧L" (one key per character) or a list. */
  shortcut?: string | string[];
  /** Runs the command. The palette then closes. */
  onSelect?: () => void;
  disabled?: boolean;
  /** The label. */
  children: ReactNode;
}

/** One command as the palette lists it. */
export interface Command extends CommandItemProps {
  key: string;
  text: string;
}

export interface CommandSection {
  heading?: string;
  commands: Command[];
}

/** The plain text inside a label, for searching. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement(node)) return textOf((node.props as { children?: ReactNode }).children);
  return "";
}

/**
 * Reads groups and commands out of the palette's children: a CommandGroup has a heading, anything
 * else is a command. Fragments are looked through, so don't wrap items in another component.
 */
export function collectCommands(children: ReactNode): CommandSection[] {
  const sections: CommandSection[] = [];
  let loose: CommandSection | undefined;
  let count = 0;
  const visit = (node: ReactNode, into?: CommandSection) => {
    Children.forEach(node, (child) => {
      if (!isValidElement(child)) return;
      const props = child.props as Partial<CommandGroupProps> & Partial<CommandItemProps>;
      if (child.type === Fragment) {
        visit(props.children, into);
        return;
      }
      if (props.heading !== undefined && !into) {
        const section: CommandSection = { heading: props.heading, commands: [] };
        sections.push(section);
        visit(props.children, section);
        return;
      }
      const target =
        into ??
        loose ??
        (() => {
          loose = { commands: [] };
          sections.push(loose);
          return loose;
        })();
      const item = props as CommandItemProps;
      target.commands.push({
        ...item,
        key: `${child.key ?? ""}:${count++}`,
        text: item.value ?? textOf(item.children),
      });
    });
  };
  visit(children);
  return sections;
}

/** A case-insensitive "contains" over the label and the keywords. */
export function matchesQuery(command: Pick<Command, "text" | "keywords">, query: string): boolean {
  const q = query.trim().toLocaleLowerCase();
  if (q === "") return true;
  return [command.text, ...(command.keywords ?? [])].some((word) =>
    word.toLocaleLowerCase().includes(q),
  );
}

/** The keys of a shortcut, one per character of a string. */
export function shortcutKeys(shortcut: string | string[]): string[] {
  return Array.isArray(shortcut) ? shortcut : Array.from(shortcut);
}

/** The empty message with the typed text in place of `{query}`. */
export function emptyText(message: ReactNode, query: string): ReactNode {
  return typeof message === "string" ? message.replaceAll("{query}", query.trim()) : message;
}

/** How many results show before the list scrolls. */
export const visibleResults = 8;

/**
 * The search, the filtered results, the highlighted command and the keyboard of one open palette.
 * Typing highlights the first match; Up and Down move; Enter runs the highlighted command.
 */
export function useCommandSearch({
  children,
  defaultQuery = "",
  onRun,
}: {
  children: ReactNode;
  defaultQuery?: string;
  onRun: (command: Command) => void;
}) {
  const [query, setQuery] = useState(defaultQuery);
  const sections = useMemo(() => collectCommands(children), [children]);
  const results = useMemo(
    () =>
      sections
        .map((section) => ({
          ...section,
          commands: section.commands.filter((command) => matchesQuery(command, query)),
        }))
        .filter((section) => section.commands.length > 0),
    [sections, query],
  );
  const flat = useMemo(() => results.flatMap((section) => section.commands), [results]);
  const firstEnabled = flat.findIndex((command) => !command.disabled);
  const [highlighted, setHighlighted] = useState(defaultQuery.trim() ? firstEnabled : -1);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setQuery(next);
    const nextFlat = sections.flatMap((section) =>
      section.commands.filter((command) => matchesQuery(command, next)),
    );
    setHighlighted(next.trim() ? nextFlat.findIndex((command) => !command.disabled) : -1);
  };

  const step = (from: number, by: 1 | -1) => {
    for (let i = from + by; i >= 0 && i < flat.length; i += by) {
      if (!flat[i]?.disabled) return i;
    }
    return from;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlighted((current) => step(current, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((current) => (current < 0 ? step(flat.length, -1) : step(current, -1)));
    } else if (event.key === "Enter") {
      const command = flat[highlighted];
      if (command && !command.disabled) {
        event.preventDefault();
        onRun(command);
      }
    }
  };

  return {
    query,
    results,
    count: flat.length,
    highlighted,
    setHighlighted,
    indexOf: (command: Command) => flat.indexOf(command),
    onChange,
    onKeyDown,
  };
}

/**
 * Keeps the list at most eight results tall, measured from the eighth result so headings in
 * between don't change the count, and scrolls the highlighted result into view.
 */
export function useListHeight(
  list: RefObject<HTMLElement | null>,
  count: number,
  highlightedId: string | undefined,
) {
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const options = element.querySelectorAll<HTMLElement>("[role=option]");
    const last = options[visibleResults - 1];
    if (options.length <= visibleResults || !last) {
      element.style.maxHeight = "";
      return;
    }
    const padding = Number.parseFloat(getComputedStyle(element).paddingBottom) || 0;
    element.style.maxHeight = `${last.offsetTop + last.offsetHeight + padding}px`;
  }, [list, count]);

  // The highlighted result is kept in view by scrolling the list alone, so an inline palette
  // further down a page never moves the page.
  useEffect(() => {
    const element = list.current;
    const option = highlightedId ? document.getElementById(highlightedId) : null;
    if (!element || !option || !element.contains(option)) return;
    const box = element.getBoundingClientRect();
    const rect = option.getBoundingClientRect();
    if (rect.top < box.top) element.scrollTop -= box.top - rect.top;
    else if (rect.bottom > box.bottom) element.scrollTop += rect.bottom - box.bottom;
  }, [list, highlightedId]);
}

/** Cmd/Ctrl + K anywhere on the page calls `toggle`. */
export function useOpenShortcut(enabled: boolean, toggle: () => void) {
  const latest = useRef(toggle);
  latest.current = toggle;
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      if (event.altKey || event.shiftKey || event.defaultPrevented) return;
      event.preventDefault();
      latest.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
}

/** Open state that works controlled or uncontrolled. */
export function useOpenState(
  open: boolean | undefined,
  defaultOpen: boolean,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const [inner, setInner] = useState(defaultOpen);
  const current = open ?? inner;
  const setOpen = useCallback(
    (next: boolean) => {
      if (open === undefined) setInner(next);
      onOpenChange?.(next);
    },
    [open, onOpenChange],
  );
  return [current, setOpen] as const;
}

const styles = commandPaletteStyles();

/**
 * Search and run anything from the keyboard. Cmd/Ctrl + K opens it with focus in the search
 * field; Up and Down move, Enter runs the highlighted command and closes it, Esc closes it.
 */
export function CommandPalette({
  open,
  defaultOpen = false,
  onOpenChange,
  placeholder,
  emptyMessage,
  emptyHint,
  variant = "dialog",
  shortcut = true,
  defaultQuery,
  "aria-label": ariaLabel,
  className,
  children,
}: CommandPaletteProps) {
  const [isOpen, setOpen] = useOpenState(open, defaultOpen, onOpenChange);
  const words = useWords().palette;
  useOpenShortcut(shortcut && variant === "dialog", () => setOpen(!isOpen));

  const panel = (onDone: () => void) => (
    <CommandPanel
      placeholder={placeholder ?? words.placeholder}
      emptyMessage={emptyMessage}
      emptyHint={emptyHint ?? words.hint}
      defaultQuery={defaultQuery}
      ariaLabel={ariaLabel ?? words.label}
      className={className}
      onDone={onDone}
    >
      {children}
    </CommandPanel>
  );

  if (variant === "inline") return panel(() => {});
  // The dialog keeps its form on phones too: near the top, the on-screen keyboard leaves the
  // results in view. Focus starts in the search field, its first control.
  return (
    <Dialog open={isOpen} onOpenChange={setOpen} adaptive="dialog">
      <DialogContent closeButton={false} className={styles.popup()}>
        <DialogTitle className="sr-only">{words.title}</DialogTitle>
        {panel(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}

/** Commands under a heading, such as "Pages" or "Actions". */
export function CommandGroup(_props: CommandGroupProps): ReactNode {
  // The palette reads groups from its children and renders them itself.
  return null;
}

/** One command: a label with an optional icon and shortcut, and what it does in `onSelect`. */
export function CommandItem(_props: CommandItemProps): ReactNode {
  // The palette reads commands from its children and renders them itself.
  return null;
}

function CommandPanel({
  placeholder,
  emptyMessage,
  emptyHint,
  defaultQuery,
  ariaLabel,
  className,
  onDone,
  children,
}: {
  placeholder: string;
  emptyMessage: ReactNode;
  emptyHint: ReactNode;
  defaultQuery?: string;
  ariaLabel: string;
  className?: string;
  onDone: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const words = useWords().palette;
  const listRef = useRef<HTMLDivElement>(null);
  const run = (command: Command) => {
    command.onSelect?.();
    onDone();
  };
  const search = useCommandSearch({ children, defaultQuery, onRun: run });
  const optionId = (index: number) => `${id}-option-${index}`;
  const activeId = search.highlighted >= 0 ? optionId(search.highlighted) : undefined;
  useListHeight(listRef, search.count, activeId);

  return (
    <div data-slot="command-palette" className={styles.panel({ className })}>
      <div className={styles.inputRow()}>
        <SearchIcon />
        <input
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={search.query}
          onChange={search.onChange}
          onKeyDown={search.onKeyDown}
          className={styles.input()}
        />
      </div>
      <div role="status" className={styles.status()}>
        {search.query.trim() ? words.results(search.count) : ""}
      </div>
      <div
        ref={listRef}
        id={`${id}-list`}
        role="listbox"
        aria-label={words.list}
        data-slot="command-palette-list"
        className={styles.list()}
      >
        {search.results.map((section, s) => (
          // biome-ignore lint/a11y/useSemanticElements: a group of options inside a listbox, not a form fieldset.
          <div
            key={section.heading ?? `section-${s}`}
            role="group"
            aria-labelledby={section.heading ? `${id}-heading-${s}` : undefined}
            className={styles.group()}
          >
            {section.heading ? (
              <div id={`${id}-heading-${s}`} role="presentation" className={styles.heading()}>
                {section.heading}
              </div>
            ) : null}
            {section.commands.map((command) => {
              const index = search.indexOf(command);
              return (
                // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: focus stays in the search field, which moves through the options with aria-activedescendant and runs them with Enter.
                <div
                  key={command.key}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === search.highlighted}
                  aria-disabled={command.disabled || undefined}
                  data-slot="command-palette-item"
                  className={styles.item()}
                  // Keeps focus in the search field while the pointer picks a command.
                  onMouseDown={(event) => event.preventDefault()}
                  onPointerMove={() => {
                    if (!command.disabled && index !== search.highlighted) {
                      search.setHighlighted(index);
                    }
                  }}
                  onClick={() => {
                    if (!command.disabled) run(command);
                  }}
                >
                  {command.icon}
                  <span className={styles.itemLabel()}>{command.children}</span>
                  {command.shortcut ? (
                    <span aria-hidden="true" className={styles.shortcut()}>
                      <Kbd keys={shortcutKeys(command.shortcut)} />
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {search.count === 0 ? (
        <div data-slot="command-palette-empty" className={styles.empty()}>
          <p className={styles.emptyTitle()}>{emptyText(emptyMessage ?? words.nothing(search.query.trim()), search.query)}</p>
          {emptyHint ? <p className={styles.emptyHint()}>{emptyHint}</p> : null}
        </div>
      ) : null}
      <div data-slot="command-palette-footer" className={styles.footer()}>
        <span className={styles.hint()}>↑↓ {words.move}</span>
        <span className={styles.hint()}>↵ {words.open}</span>
        <span className={styles.hint()}>{words.closeKey} {words.close}</span>
      </div>
    </div>
  );
}

function SearchIcon() {
  return <Icon name="search" />;
}
