import {
  createContext,
  type DragEvent,
  type PointerEvent,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { grab } from "#lib/grab";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";

/** Where something would land: inside a place, or beside it. */
export type DropZone = "into" | "before" | "after";
export interface DropTarget {
  /** What the place is called in its `data-drop`: "folder:ops". */
  key: string;
  zone: DropZone;
  /** What would happen: "Move to Operations". */
  says: string;
}
export interface Carried {
  ids: readonly string[];
  x: number;
  y: number;
  over?: DropTarget;
}
export interface CarryAreaProps {
  /** Everything that goes along when this one is picked up, itself included. */
  along?: (id: string) => readonly string[];
  /** The mark and name beside the pointer. */
  show: (id: string) => { name: string; mark?: ReactNode };
  /** What a drop there would do, in words. null when it can't go there but may go to the place around it, false when it can go to neither. */
  may: (ids: readonly string[], key: string, zone: DropZone) => string | null | false;
  onDrop: (ids: readonly string[], target: DropTarget) => void;
  /** Something was held over a place for a moment. A closed one opens. */
  onWait?: (key: string) => void;
  /** Said while it is over nothing that takes it. */
  hint: string;
  /** Shows something as being carried without a pointer. */
  carried?: Carried;
  children: ReactNode;
}

interface Store {
  get: () => Carried | undefined;
  set: (next?: Carried) => void;
  listen: (run: () => void) => () => void;
  area: { current: CarryAreaProps };
}
const makeStore = (area: Store["area"]): Store => {
  let now: Carried | undefined;
  const all = new Set<() => void>();
  return {
    area,
    get: () => now,
    set: (next) => {
      now = next;
      for (const run of all) run();
    },
    listen: (run) => {
      all.add(run);
      return () => all.delete(run);
    },
  };
};
const Area = createContext<Store | null>(null);
const nothing = () => () => {};
/** Reads one thing about what is carried, so that a row only draws again when that changes. */
function useCarried<T extends string | boolean | undefined>(read: (now?: Carried) => T): T {
  const store = useContext(Area);
  const get = () => read(store?.get());
  return useSyncExternalStore(store?.listen ?? nothing, get, get);
}

function find(area: CarryAreaProps, ids: readonly string[], x: number, y: number): DropTarget | undefined {
  let el = document.elementFromPoint?.(x, y)?.closest<HTMLElement>("[data-drop]");
  for (; el; el = el.parentElement?.closest<HTMLElement>("[data-drop]")) {
    const { drop: key = "", edges } = el.dataset;
    const r = el.getBoundingClientRect();
    const at = edges === "x" ? (x - r.left) / r.width : (y - r.top) / r.height;
    const third: DropZone = at < 0.27 ? "before" : at > 0.73 ? "after" : "into";
    const zones: DropZone[] = edges ? [third, "into", at < 0.5 ? "before" : "after"] : ["into"];
    for (const zone of new Set(zones)) {
      const says = area.may(ids, key, zone);
      if (says === false) return undefined;
      if (says) return { key, zone, says };
    }
  }
  return undefined;
}

/** Around everything that things can be carried between, once for a window: a card from the page can then land on a project in the sidebar. Without it the parts inside stay where they are. */
export function CarryArea(props: CarryAreaProps) {
  const area = useRef(props);
  area.current = props;
  const [store] = useState(() => makeStore(area));
  const { carried } = props;
  useEffect(() => {
    if (!carried) return;
    store.set(carried);
    return () => store.set();
  }, [store, carried]);
  return (
    <Area value={store}>
      {props.children}
      <Ghost store={store} />
    </Area>
  );
}

/** Makes something that can be picked up. Spread `props` on its element. */
export function useCarry(id: string) {
  const store = useContext(Area);
  const carried = useCarried((now) => Boolean(now?.ids.includes(id)));
  if (!store) return { carried: false, props: {} };
  const onPointerDown = (e: PointerEvent) => {
    let ids: readonly string[] = [id];
    let wait: ReturnType<typeof setTimeout> | undefined;
    let over = "";
    grab(e, {
      onStart: () => {
        ids = store.area.current.along?.(id) ?? [id];
      },
      onMove: (x, y) => {
        const target = find(store.area.current, ids, x, y);
        store.set({ ids, x, y, over: target });
        const key = target?.zone === "into" ? target.key : "";
        if (key === over) return;
        over = key;
        clearTimeout(wait);
        if (key) wait = setTimeout(() => store.area.current.onWait?.(key), 560);
      },
      onEnd: (dropped) => {
        clearTimeout(wait);
        const target = store.get()?.over;
        store.set();
        if (dropped && target) store.area.current.onDrop(ids, target);
      },
    });
  };
  return { carried, props: { onPointerDown, onDragStart: (e: DragEvent) => e.preventDefault() } };
}

/** Makes a place that takes things. `edges` lets them also land before or after it: "y" for rows, "x" for cards. */
export function useDrop(key: string, edges?: "x" | "y") {
  const zone = useCarried((now) => (now?.over?.key === key ? now.over.zone : undefined));
  return { zone, props: { "data-drop": key, "data-edges": edges } };
}

/** What is being carried, beside the pointer, with where it would land. */
function Ghost({ store }: { store: Store }) {
  const words = useWords().carry;
  const now = useSyncExternalStore(store.listen, store.get, store.get);
  const first = now?.ids[0];
  if (!now || first === undefined) return null;
  const { show, hint } = store.area.current;
  const { name, mark } = show(first);
  const many = now.ids.length > 1;
  const x = Math.min(now.x + 12, innerWidth - 270);
  const y = Math.min(now.y + 10, innerHeight - 70);
  return (
    <div
      className="pointer-events-none fixed top-0 left-0 z-(--z-toast) text-ui"
      style={{ transform: `translate(${x}px, ${y}px)` }}
    >
      <div className="mg-pop relative inline-block max-w-[260px]">
        {many && (
          <span className="absolute inset-0 translate-x-1 translate-y-1 rounded-control border border-border bg-popover" />
        )}
        <div className="relative rounded-control border border-border bg-popover px-2.5 py-1.5 shadow-overlay">
          <div className="flex items-center gap-2" aria-hidden="true">
            {mark}
            <span className="truncate font-medium">{many ? words.many(now.ids.length) : name}</span>
          </div>
          <div
            role="status"
            className={cn("truncate text-tiny", now.over ? "text-accent-text" : "text-muted-foreground")}
          >
            {now.over?.says ?? hint}
          </div>
        </div>
      </div>
    </div>
  );
}

export interface DropMarkProps {
  zone?: DropZone;
  axis?: "x" | "y";
  /** Where the line between rows begins, in px. */
  indent?: number;
  className?: string;
}
/** Where a drop would go: a line beside it, or a ring around what takes it in. Its parent has to be positioned. */
export function DropMark({ zone, axis = "y", indent = 0, className }: DropMarkProps) {
  if (!zone) return null;
  const mark = "pointer-events-none absolute z-10";
  if (zone === "into")
    return (
      <span
        className={cn(mark, "inset-0 rounded-control bg-accent/10 ring-2 ring-ring ring-inset", className)}
      />
    );
  if (axis === "x")
    return (
      <span
        className={cn(
          mark,
          "inset-y-0 w-0.5 rounded-full bg-ring",
          zone === "before" ? "-left-[9px]" : "-right-[9px]",
          className,
        )}
      />
    );
  return (
    <span
      className={cn(
        mark,
        "right-1 h-0.5 rounded-full bg-ring before:absolute before:-top-[3px] before:left-0 before:size-2 before:rounded-full before:border-2 before:border-ring before:bg-background",
        zone === "before" ? "-top-px" : "-bottom-px",
        className,
      )}
      style={{ left: indent }}
    />
  );
}
