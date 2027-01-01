import {
  ArrowRight,
  Check,
  GripVertical,
  LayoutDashboard,
  type LucideIcon,
  Scaling,
  Trash2,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { grab } from "#lib/grab";
import { move } from "#lib/motion";
import type { KindName } from "#lib/types";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { ContextMenu } from "#ui/context-menu";
import { DropdownMenuItem, DropdownMenuSeparator } from "#ui/dropdown-menu";

/** Small, wide, large and full width. */
export const cardSizes = ["s", "m", "l", "xl"] as const;
export type CardSize = (typeof cardSizes)[number];
/* A row holds three small cards, or a wide one and a small one, or one of full width, so rows always end on the same edge. */
const spans: Record<CardSize, string> = {
  s: "@[620px]:col-span-6 @[940px]:col-span-4",
  m: "@[940px]:col-span-8",
  l: "row-span-2 @[940px]:col-span-8",
  xl: "",
};

/** What a card needs to be moved. HomeCards gives it. */
export interface HomeCardMove {
  /** Its place, from 0. Cards rise in one after another. */
  index?: number;
  dragging?: boolean;
  onGrab?: (e: PointerEvent) => void;
  /** A key on the dots of the bar while arranging. */
  onMoveKey?: (e: KeyboardEvent) => void;
  /** The dots lost the focus, so the move is over. */
  onMoveEnd?: () => void;
  /** The id of the sentence that says which keys move it. */
  hint?: string;
}
export interface HomeCardProps extends HomeCardMove {
  id: string;
  /** One to three words: "Due next". */
  name: string;
  icon: LucideIcon;
  /** The kind of item whose colour the icon borrows. */
  like: KindName;
  size: CardSize;
  onSize: (size: CardSize) => void;
  onRemove: () => void;
  /** Whether Home is being arranged: the content rests, and the bar with sizes shows. */
  arranging?: boolean;
  /** Starts arranging. The right-click menu calls it. */
  onArrange: () => void;
  /** A link to the full page: a CardLink. */
  action?: ReactNode;
  /** A yellow note, with no icon and no line. */
  sticky?: boolean;
  children: ReactNode;
}

/** One card on Home: a small live view of something in the workspace. */
export function HomeCard(props: HomeCardProps) {
  const { id, name, icon: Icon, like, size, onSize, onRemove, arranging = false, sticky } = props;
  const words = useWords().home;
  const paints = { "--ground": `var(--obj-${like})`, "--ink": `var(--obj-${like}-ink)` } as CSSProperties;
  return (
    <motion.section
      layout={arranging ? "position" : false}
      transition={{ layout: move.base }}
      aria-label={name}
      data-card={id}
      className={cn(
        "home-card mg-rise relative col-span-full min-h-0 look-card",
        sticky && "is-sticky bg-(--sticky-yellow)",
        spans[size],
        props.dragging && "z-10 opacity-60 shadow-overlay",
        arranging && !props.dragging && "ring-1 ring-input",
      )}
      style={{ animationDelay: `${Math.min(props.index ?? 0, 8) * 35}ms` }}
    >
      <ContextMenu
        className="h-full"
        items={
          <>
            {cardSizes.map((one) => (
              <DropdownMenuItem
                key={one}
                label={words.sizes[one]}
                icon={size === one ? <Check size={15} /> : <Scaling size={15} className="opacity-0" />}
                onClick={() => onSize(one)}
              >
                {words.sizes[one]}
                {size === one && <span className="sr-only">, {words.now}</span>}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem icon={<LayoutDashboard size={15} />} onClick={props.onArrange}>
              {words.arrange}
            </DropdownMenuItem>
            <DropdownMenuItem icon={<Trash2 size={15} />} variant="destructive" onClick={onRemove}>
              {words.remove}
            </DropdownMenuItem>
          </>
        }
      >
        <div className="home-card-in flex h-full min-h-0 flex-col">
          <header
            className={cn(
              "mb-3 flex h-6 shrink-0 items-center gap-2",
              sticky && "text-(--sticky-ink)",
              arranging && "invisible",
            )}
          >
            {!sticky && (
              <span className="home-icon" style={paints}>
                <Icon aria-hidden="true" />
              </span>
            )}
            <h2 className="truncate font-semibold">{name}</h2>
            <span className="flex-1" />
            {!arranging && props.action}
          </header>
          <div className={cn("flex min-h-0 flex-1 flex-col", arranging && "opacity-50")} inert={arranging}>
            {props.children}
          </div>
        </div>
      </ContextMenu>
      {arranging && <Arrange {...props} />}
    </motion.section>
  );
}

/** Over a card while Home is arranged. Any part of it drags the card. */
function Arrange({ name, size, onSize, onRemove, onGrab, onMoveKey, onMoveEnd, hint }: HomeCardProps) {
  const words = useWords().home;
  const small = "reach grid size-6 place-items-center rounded-badge";
  return (
    <div
      onPointerDown={onGrab}
      className="mg-fade absolute inset-0 cursor-grab rounded-card active:cursor-grabbing"
    >
      <div
        data-float=""
        className="absolute inset-x-2 top-2 flex items-center gap-1 look-float rounded-control border-0 bg-popover p-1"
      >
        <button
          type="button"
          aria-label={words.move(name)}
          aria-describedby={hint}
          onKeyDown={onMoveKey}
          onBlur={onMoveEnd}
          className={cn(small, "shrink-0 cursor-grab text-muted-foreground active:cursor-grabbing")}
        >
          <GripVertical size={15} aria-hidden="true" />
        </button>
        <span className="truncate text-meta font-medium">{name}</span>
        <span className="flex-1" />
        <span className="flex items-center gap-0.5" data-no-drag="">
          {cardSizes.map((one) => (
            <button
              key={one}
              type="button"
              aria-label={words.size(words.sizes[one], one.toUpperCase())}
              title={words.sizes[one]}
              aria-pressed={size === one}
              onClick={() => onSize(one)}
              className={cn(
                small,
                "text-tiny font-medium",
                size === one ? "bg-nav-active text-foreground" : "text-muted-foreground hover:bg-hover",
              )}
            >
              {one.toUpperCase()}
            </button>
          ))}
          <button
            type="button"
            aria-label={words.removeOne(name)}
            onClick={onRemove}
            className={cn(small, "text-muted-foreground hover:bg-danger-subtle hover:text-danger-text")}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </span>
      </div>
    </div>
  );
}

export interface HomeCardsProps {
  /** The cards in their order. */
  cards: readonly { id: string; name: string }[];
  arranging?: boolean;
  /** Gets all ids in their new order, also while a card is still being dragged. */
  onOrder: (ids: string[]) => void;
  /** Draws one card. Give it to the HomeCard with `move` spread on it. */
  draw: (id: string, move: HomeCardMove) => ReactNode;
}
/** Home's grid. While it is arranged a card is moved by dragging it, or with the arrow keys on its dots. */
export function HomeCards({ cards, arranging = false, onOrder, draw }: HomeCardsProps) {
  const words = useWords().home;
  const box = useRef<HTMLDivElement>(null);
  const hint = useId();
  const [held, setHeld] = useState<string>();
  const [said, setSaid] = useState("");
  // The order before a move, so that Escape can bring it back.
  const before = useRef<string[] | null>(null);
  const latest = useRef({ cards, onOrder });
  latest.current = { cards, onOrder };

  const say = (id: string, order: readonly string[]) => {
    const name = cards.find((card) => card.id === id)?.name ?? "";
    return words.place(name, order.indexOf(id) + 1, order.length);
  };
  const ids = () => latest.current.cards.map((card) => card.id);
  const put = (id: string, to: number) => {
    const order = ids().filter((other) => other !== id);
    order.splice(clamp(to, 0, order.length), 0, id);
    latest.current.onOrder(order);
    return order;
  };
  const onGrab = (id: string) => (e: PointerEvent) => {
    let last = "";
    grab(e, {
      onStart: () => {
        before.current = ids();
        setHeld(id);
        setSaid(words.lifted(say(id, ids())));
      },
      onMove: (x, y) => {
        const all = [...(box.current?.querySelectorAll<HTMLElement>("[data-card]") ?? [])];
        const over = all.find((card) => {
          const r = card.getBoundingClientRect();
          return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        })?.dataset.card;
        // Two cards of different sizes can change places under a still pointer. The next move waits until it has left the card.
        if (!over || over === last) return;
        last = over;
        if (over !== id) put(id, ids().indexOf(over));
      },
      onEnd: (dropped) => {
        if (!dropped && before.current) latest.current.onOrder(before.current);
        const order = dropped ? ids() : (before.current ?? ids());
        setSaid((dropped ? words.down : words.back)(say(id, order)));
        before.current = null;
        setHeld(undefined);
      },
    });
  };
  const onMoveKey = (id: string, at: number) => (e: KeyboardEvent) => {
    const to = {
      ArrowLeft: at - 1,
      ArrowUp: at - 1,
      ArrowRight: at + 1,
      ArrowDown: at + 1,
      Home: 0,
      End: cards.length - 1,
    }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      before.current ??= ids();
      setSaid(say(id, put(id, to)));
    }
    if (e.key === "Escape" && before.current) {
      e.preventDefault();
      onOrder(before.current);
      setSaid(words.back(say(id, before.current)));
      before.current = null;
    }
  };
  return (
    <div className="@container">
      {arranging && (
        <>
          <p id={hint} className="sr-only">
            {words.moveHint}
          </p>
          <p role="status" className="sr-only">
            {said}
          </p>
        </>
      )}
      <div ref={box} className="home-cards">
        {cards.map(({ id }, index) =>
          draw(id, {
            index,
            hint,
            dragging: held === id,
            onGrab: onGrab(id),
            onMoveKey: onMoveKey(id, index),
            onMoveEnd: () => {
              if (!held) before.current = null;
            },
          }),
        )}
      </div>
    </div>
  );
}

/** A link at the top of a card that leads to the full page. */
export function CardLink({ children, className, ...rest }: ComponentProps<"a">) {
  return (
    <a
      {...rest}
      className={cn(
        "reach flex shrink-0 items-center gap-1 rounded-badge text-meta text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      {children}
      <ArrowRight size={12} aria-hidden="true" />
    </a>
  );
}
/** What a card says while it has nothing to show. */
export const CardEmpty = ({ children }: { children: ReactNode }) => (
  <p className="grid flex-1 place-items-center px-4 text-center text-muted-foreground">{children}</p>
);

/** How much of the foot of a card the sentence about the rest takes, in px. */
const foot = 20;
export interface CardListProps {
  /** One `li` for each thing. */
  children: ReactNode[];
}
/** The things on a card. Only those that fit whole are shown, and it says when there are more. */
export function CardList({ children }: CardListProps) {
  const words = useWords().home;
  const box = useRef<HTMLDivElement>(null);
  const all = children.length;
  const [shown, setShown] = useState(all);
  const measure = () => {
    const el = box.current;
    const rows = [...(el?.querySelectorAll("li") ?? [])];
    const room = el?.clientHeight;
    if (!room) return setShown(rows.length);
    const within = (limit: number) => rows.filter((li) => li.offsetTop + li.offsetHeight <= limit + 1).length;
    const count = within(room) === rows.length ? rows.length : Math.max(1, within(room - foot));
    // A row that doesn't fit is out of sight for everybody, so nothing in it can have the focus.
    rows.forEach((li, at) => {
      li.style.visibility = at < count ? "" : "hidden";
    });
    setShown(count);
  };
  const latest = useRef(measure);
  latest.current = measure;
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    if (!box.current || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => latest.current());
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return (
    <div
      ref={box}
      className="relative -mx-2 min-h-0 flex-1 overflow-clip [&_:is(a,button)]:outline-offset-[-2px]"
    >
      <ul>{children}</ul>
      {shown < all && (
        <p className="absolute inset-x-2 bottom-0 text-meta text-muted-foreground">
          {words.first(shown, all)}
        </p>
      )}
    </div>
  );
}

export interface CardNoteProps {
  value: string;
  onChange: (value: string) => void;
}
/** What is written on the sticky note. */
export function CardNote({ value, onChange }: CardNoteProps) {
  const words = useWords().home;
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={words.note}
      placeholder={words.noteHint}
      className="flex-1 resize-none rounded-badge bg-transparent font-hand text-heading leading-snug font-normal text-(--sticky-ink) outline-offset-4 outline-(--sticky-ink) placeholder:text-(--sticky-ink)/70"
    />
  );
}
