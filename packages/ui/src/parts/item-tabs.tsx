import { ChevronDown, Columns2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type KeyboardEvent, useLayoutEffect, useRef, useState } from "react";
import { tabKeys } from "#lib/keys";
import { move } from "#lib/motion";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { ContextMenu } from "#ui/context-menu";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "#ui/dropdown-menu";
import { DropMark, useCarry, useDrop } from "./carry";
import { ItemMark, type MarkedItem } from "./item-mark";

export interface OpenItem {
  id: string;
  name: string;
  item: MarkedItem;
  /** Whether it is in the trash. It stays open, and its title says so. */
  trashed?: boolean;
}
export interface ItemTabsProps {
  tabs: readonly OpenItem[];
  /** The id of the one on screen. */
  current?: string;
  onOpen: (id: string) => void;
  onClose: (ids: string[]) => void;
  /** Opens one beside the page. */
  onAside?: (id: string) => void;
  /** Puts a tab beside another one, with the keys. By pointer a CarryArea does it: a tab is the place `tab:<id>`. */
  onMove?: (id: string, zone: "before" | "after", beside: string) => void;
}

/** The narrowest a tab gets, the narrowest the open one gets, and the widest, in px. */
const least = 44;
const leastHere = 132;
const most = 188;

/** Open items. They shrink to fit like a browser's, and never scroll. */
export function ItemTabs(props: ItemTabsProps) {
  const { tabs, current, onOpen, onClose, onAside, onMove } = props;
  const words = useWords().tabs;
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  const [target, setTarget] = useState("");
  const any = tabs.length > 0;
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !any || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => setWidth(el.clientWidth || 900));
    watch.observe(el);
    setWidth(el.clientWidth || 900);
    return () => watch.disconnect();
  }, [any]);
  if (!any) return <div className="h-full min-w-0 flex-1" />;

  // When even the smallest tabs don't fit, the ones around the open one show, and the menu has them all.
  const fit = Math.max(1, Math.floor((width - leastHere - 4) / (least + 4)) + 1);
  const at = tabs.findIndex((tab) => tab.id === current);
  const from =
    tabs.length <= fit ? 0 : Math.min(tabs.length - fit, Math.max(0, Math.max(0, at) - Math.floor(fit / 2)));
  const shown = tabs.slice(from, from + fit);
  const stop = at < 0 ? shown[0]?.id : current;
  const all = tabs.map((tab) => tab.id);
  const nth = all.indexOf(target);

  /** Focuses the tab that is one stop for Tab, once it has been drawn. */
  const refocus = (find: string) =>
    setTimeout(() => box.current?.querySelector<HTMLElement>(find)?.focus(), 60);
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const tab = (e.target as HTMLElement).closest('[role="tab"]')?.closest<HTMLElement>("[data-tab]");
    const id = tab?.dataset.tab;
    if (!id) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      onClose([id]);
      refocus(`[data-tab]:not([data-tab="${CSS.escape(id)}"]) [role="tab"][tabindex="0"]`);
    } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && /^Page(Up|Down)$/.test(e.key)) {
      const back = e.key === "PageUp";
      const beside = all[all.indexOf(id) + (back ? -1 : 1)];
      if (!beside || !onMove) return;
      e.preventDefault();
      onMove(id, back ? "before" : "after", beside);
      refocus(`[data-tab="${CSS.escape(id)}"] [role="tab"]`);
    } else tabKeys(e);
  };

  return (
    <>
      <ContextMenu
        className="tabs flex h-full min-w-0 flex-1 overflow-hidden"
        onContextMenuCapture={(e) =>
          setTarget(
            (e.target as HTMLElement).closest<HTMLElement>("[data-tab]")?.dataset.tab ?? current ?? "",
          )
        }
        items={
          <>
            {onAside && (
              <>
                <DropdownMenuItem icon={<Columns2 size={15} />} onClick={() => onAside(target)}>
                  {words.aside}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem icon={<X size={15} />} onClick={() => onClose([target])}>
              {words.closeOne}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={tabs.length < 2}
              onClick={() => onClose(all.filter((id) => id !== target))}
            >
              {words.closeOthers}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={nth >= tabs.length - 1} onClick={() => onClose(all.slice(nth + 1))}>
              {words.closeRight}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onClose(all)}>{words.closeAll}</DropdownMenuItem>
          </>
        }
      >
        <div
          ref={box}
          role="tablist"
          aria-label={words.label}
          onKeyDown={keys}
          className="tabs flex h-full min-w-0 flex-1 gap-1 overflow-hidden px-px"
        >
          <AnimatePresence initial={false}>
            {shown.map((tab) => (
              <Tab
                key={tab.id}
                tab={tab}
                here={tab.id === current}
                stop={tab.id === stop}
                onOpen={() => onOpen(tab.id)}
                onClose={() => onClose([tab.id])}
              />
            ))}
          </AnimatePresence>
        </div>
      </ContextMenu>
      {tabs.length > 5 && (
        <DropdownMenu
          align="end"
          className="max-h-[70vh] min-w-60"
          trigger={
            <button
              type="button"
              aria-label={words.count(tabs.length)}
              title={words.all}
              className="reach flex h-7 shrink-0 items-center gap-0.5 self-center rounded-control px-1.5 text-meta text-muted-foreground tabular-nums hover:bg-hover hover:text-foreground"
            >
              {tabs.length}
              <ChevronDown size={12} aria-hidden="true" />
            </button>
          }
        >
          {tabs.map((tab) => (
            <DropdownMenuItem
              key={tab.id}
              label={tab.name}
              icon={<ItemMark item={tab.item} size={16} />}
              onClick={() => onOpen(tab.id)}
            >
              {tab.name}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem icon={<X size={15} />} onClick={() => onClose(all)}>
            {words.closeAll}
          </DropdownMenuItem>
        </DropdownMenu>
      )}
    </>
  );
}

interface TabProps {
  tab: OpenItem;
  here: boolean;
  /** Whether Tab stops at it. */
  stop: boolean;
  onOpen: () => void;
  onClose: () => void;
}
function Tab({ tab, here, stop, onOpen, onClose }: TabProps) {
  const words = useWords().tabs;
  const carry = useCarry(tab.id);
  const drop = useDrop(`tab:${tab.id}`, "x");
  const gone = { opacity: 0, flexBasis: "0px", minWidth: "0px" };
  return (
    <motion.div
      role="presentation"
      data-tab={tab.id}
      {...drop.props}
      initial={gone}
      animate={{ opacity: 1, flexBasis: `${most}px`, minWidth: `${here ? leastHere : least}px` }}
      exit={gone}
      transition={move.base}
      className="@container relative shrink grow-0"
    >
      <div
        {...carry.props}
        onAuxClick={(e) => e.button === 1 && onClose()}
        title={tab.trashed ? words.trashed(tab.name) : tab.name}
        className={cn(
          "tab group/tab flex items-center gap-1.5 overflow-hidden pr-1 pl-2.5 text-meta transition-colors duration-fast",
          here && "is-on off-frame font-medium",
          carry.carried && "opacity-40",
        )}
      >
        <button
          type="button"
          role="tab"
          aria-selected={here}
          aria-keyshortcuts="Delete"
          aria-label={tab.trashed ? words.trashed(tab.name) : tab.name}
          tabIndex={stop ? 0 : -1}
          onClick={onOpen}
          className="flex h-full min-w-0 flex-1 items-center gap-1.5 text-left outline-offset-[-2px]"
        >
          <ItemMark item={tab.item} size={15} />
          <span className="truncate @max-[60px]:hidden">{tab.name}</span>
        </button>
        <button
          type="button"
          data-no-drag=""
          // For the pointer only: a strip of tabs holds nothing but tabs, and Delete closes the one with the focus.
          tabIndex={-1}
          aria-hidden="true"
          title={words.close(tab.name)}
          onClick={onClose}
          className={cn(
            "grid size-5 shrink-0 place-items-center rounded-badge opacity-0 transition-opacity duration-fast group-hover/tab:opacity-100 hover:bg-muted-hover",
            here ? "opacity-100 @max-[60px]:hidden" : "@max-[84px]:hidden",
          )}
        >
          <X size={12} aria-hidden="true" />
        </button>
      </div>
      <DropMark zone={drop.zone} axis="x" />
    </motion.div>
  );
}
