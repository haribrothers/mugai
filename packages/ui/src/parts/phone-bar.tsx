import { ChevronsUpDown, CloudOff, type LucideIcon, PanelLeft, Plus, Search, Sparkles } from "lucide-react";
import { type MouseEvent, type ReactNode, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { DropdownMenu } from "#ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";
import { Sheet, SheetContent } from "#ui/sheet";
import { Logo } from "../logos/logo";

export interface PhonePlace {
  id: string;
  /** One word, the same as in the sidebar. */
  name: string;
  icon: LucideIcon;
  href: string;
  /** How many new things wait there. */
  unread?: number;
}
export interface PhoneBarProps {
  /** Android has taller places, a pill behind the one you are on, and Create floating over the page. */
  platform: "ios" | "android";
  /** The name of the workspace, and its menu. */
  workspace: string;
  workspaceMenu: ReactNode;
  /** The four under the thumb: two on each side of Create. */
  places: readonly PhonePlace[];
  /** The places in the drawer. */
  more?: readonly PhonePlace[];
  /** The id of the place you are on. */
  current?: string;
  /** Goes to a place. Left out, its link does. */
  onGo?: (place: PhonePlace) => void;
  /** What can be made, as menu items. Left out for somebody who can't make anything. */
  create?: ReactNode;
  /** On Android: takes Create off the page, for a page that has its own things in that corner. */
  hideCreate?: boolean;
  /** While a recording runs: the RecordingDot. */
  recording?: ReactNode;
  /** While there is no connection: why, in a few words, and the note about what still works. */
  offline?: { why: string; note: ReactNode };
  /** Opens the assistant. Left out where it is hidden. */
  onAsk?: () => void;
  /** Whether the assistant is on screen. */
  asking?: boolean;
  onSearch: () => void;
  /** Whether the drawer is open. Left out, the bar keeps that itself. */
  drawerOpen?: boolean;
  onDrawerChange?: (open: boolean) => void;
  /** In the drawer under the places: the Sidebar. */
  drawer?: ReactNode;
  /** At the foot of the drawer. */
  drawerFoot?: ReactNode;
  /** The page. It fills the room between the two bars and brings its own scrolling. */
  children: ReactNode;
}

const button = "grid size-11 shrink-0 place-items-center rounded-control text-muted-foreground";

/** The places people go most and Create under the thumb, the page above them, and a drawer for the rest. */
export function PhoneBar(props: PhoneBarProps) {
  const { platform, places, more = [], current, create, offline, onAsk, asking } = props;
  const words = useWords().phone;
  const [own, setOwn] = useState(false);
  const open = props.drawerOpen ?? own;
  const setOpen = (next: boolean) => {
    setOwn(next);
    props.onDrawerChange?.(next);
  };
  const android = platform === "android";
  const go = (e: MouseEvent, place: PhonePlace) => {
    setOpen(false);
    if (!props.onGo || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    props.onGo(place);
  };
  const tab = (place: PhonePlace) => (
    <Place
      key={place.id}
      place={place}
      here={place.id === current}
      android={android}
      onClick={(e) => go(e, place)}
    />
  );
  const make = (className: string, size: number, align: "center" | "end") => (
    <DropdownMenu
      align={align}
      className="min-w-52"
      trigger={
        <button
          type="button"
          aria-label={words.create}
          className={cn("grid shrink-0 place-items-center bg-(--make) text-(--make-ink)", className)}
        >
          <Plus size={size} strokeWidth={2.2} aria-hidden="true" />
        </button>
      }
    >
      {create}
    </DropdownMenu>
  );
  return (
    <div className="phone-bars flex h-full flex-col">
      <header className="on-bar shrink-0 pt-(--safe-top)">
        <div className="flex h-12 items-center gap-1 px-2">
          <button type="button" aria-label={words.drawer} onClick={() => setOpen(true)} className={button}>
            <PanelLeft size={20} aria-hidden="true" />
          </button>
          <DropdownMenu
            align="start"
            className="min-w-64"
            trigger={
              <button
                type="button"
                className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-control px-1 font-semibold"
              >
                <Logo size={22} />
                <span className="truncate">{props.workspace}</span>
                <ChevronsUpDown size={13} aria-hidden="true" className="shrink-0 text-muted-foreground" />
              </button>
            }
          >
            {props.workspaceMenu}
          </DropdownMenu>
          {props.recording}
          {offline && (
            <Popover side="bottom" align="end">
              <PopoverTrigger
                render={
                  <button
                    type="button"
                    aria-label={words.offline(offline.why)}
                    className={cn(button, "text-marigold-text")}
                  >
                    <CloudOff size={20} aria-hidden="true" />
                  </button>
                }
              />
              <PopoverContent
                aria-label={offline.why}
                className="w-[calc(100vw-24px)] max-w-[360px] p-4 text-ui"
              >
                {offline.note}
              </PopoverContent>
            </Popover>
          )}
          {onAsk && (
            <button
              type="button"
              aria-label={words.ask}
              aria-current={asking ? "page" : undefined}
              onClick={onAsk}
              className={cn(button, asking && "text-(--here)")}
            >
              <Sparkles size={20} aria-hidden="true" />
            </button>
          )}
          <button type="button" aria-label={words.search} onClick={props.onSearch} className={button}>
            <Search size={20} aria-hidden="true" />
          </button>
        </div>
      </header>
      <main data-pane="sheet" className="phone-page relative min-h-0 flex-1 overflow-clip text-foreground">
        {props.children}
        {android &&
          create &&
          !props.hideCreate &&
          make("absolute right-4 bottom-4 z-10 size-14 rounded-overlay shadow-overlay", 25, "end")}
      </main>
      <nav
        aria-label={words.places}
        className="on-bar flex shrink-0 items-center gap-1 px-2 pt-1 pb-[max(4px,var(--safe-bottom))]"
      >
        {places.slice(0, 2).map(tab)}
        {!android && create && make("mx-1 size-12 rounded-full", 23, "center")}
        {places.slice(2).map(tab)}
      </nav>
      <Sheet open={open} onOpenChange={setOpen} side="left">
        <SheetContent
          aria-label={words.drawer}
          closeButton={false}
          className="on-bar w-[86vw]! gap-0! px-3 pt-[calc(12px+var(--safe-top))] pb-[calc(12px+var(--safe-bottom))]"
        >
          {more.length > 0 && (
            <nav aria-label={words.more} className="mb-3 grid grid-cols-2 gap-1">
              {more.map((place) => (
                <a
                  key={place.id}
                  href={place.href}
                  aria-current={place.id === current ? "page" : undefined}
                  onClick={(e) => go(e, place)}
                  className={cn(
                    "flex h-11 items-center gap-2.5 rounded-control px-3",
                    place.id === current ? "bg-nav-active font-medium" : "hover:bg-hover",
                  )}
                >
                  <place.icon size={18} aria-hidden="true" />
                  {place.name}
                </a>
              ))}
            </nav>
          )}
          <div data-scrolls="" className="ring-in min-h-0 flex-1 overflow-y-auto [--row:44px]">
            {props.drawer}
          </div>
          {props.drawerFoot && (
            <div className="flex h-11 items-center pl-1.5 text-meta text-muted-foreground">
              {props.drawerFoot}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

interface PlaceProps {
  place: PhonePlace;
  here: boolean;
  android: boolean;
  onClick: (e: MouseEvent) => void;
}
function Place({ place, here, android, onClick }: PlaceProps) {
  const words = useWords().phone;
  const icon = <place.icon size={android ? 20 : 21} strokeWidth={1.8} aria-hidden="true" />;
  return (
    <a
      href={place.href}
      aria-current={here ? "page" : undefined}
      onClick={onClick}
      className={cn(
        "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-control text-tiny leading-none",
        android ? "h-14" : "h-12",
        here ? "font-medium text-(--here)" : "text-muted-foreground",
      )}
    >
      {android ? (
        <span
          className={cn(
            "grid h-7 w-14 place-items-center rounded-full transition-colors duration-base",
            here && "bg-nav-active",
          )}
        >
          {icon}
        </span>
      ) : (
        icon
      )}
      {place.name}
      {Boolean(place.unread) && (
        <>
          <span className="absolute top-1 left-[calc(50%+7px)] size-2 rounded-full bg-marigold" />
          <span className="sr-only">{words.unread(place.unread ?? 0)}</span>
        </>
      )}
    </a>
  );
}
