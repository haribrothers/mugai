import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { dayDiff, dayOfWeek, isoDay, useDays } from "#lib/days";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";

export interface TimelineStop {
  id: string;
  name: string;
  day: string;
  done?: boolean;
}
export interface TimelineBar {
  id: string;
  name: string;
  /** The first and the last day, as 2026-12-28. Without both of them there is no bar. */
  start?: string;
  end?: string;
  /** One of the paints. */
  tone: string;
  /** 18, before the name. */
  mark?: ReactNode;
  /** How much is done, 0 to 1. */
  share?: number;
  /** Short and dated: "At risk, 2 days ago". */
  note?: string;
  /** Milestones, as diamonds on the bar. */
  stops?: readonly TimelineStop[];
  onOpen?: () => void;
}
export interface TimelineLane {
  id: string;
  /** A line above its bars. */
  name?: ReactNode;
  bars: readonly TimelineBar[];
}
export type TimelineZoom = "weeks" | "months" | "quarters";
/** How wide one day is, in px. */
const wide: Record<TimelineZoom, number> = { weeks: 34, months: 14, quarters: 6 };

export interface TimelineProps {
  lanes: readonly TimelineLane[];
  zoom: TimelineZoom;
  /** Somebody moved a bar or one of its ends. Left out, it is only to look at. */
  onMove?: (id: string, start: string, end: string) => void;
  /** The width of the names, in px: 240, or 140 on a phone. Default: 240. */
  side?: number;
  /** The height of a row, in px: 40, or 60 with notes. Default: 40. */
  tall?: number;
  /** What it shows, for a screen reader. */
  label: string;
  /** Shows when there is no bar at all. */
  empty?: ReactNode;
}

type Grip = "all" | "start" | "end";
/** Where a bar lies after a move, in days from today. An end never passes the other one. */
function moved(bar: TimelineBar, grip: Grip, by: number): [number, number] {
  const from = dayDiff(bar.start ?? "");
  const to = dayDiff(bar.end ?? "");
  if (grip === "all") return [from + by, to + by];
  return grip === "start" ? [Math.min(from + by, to), to] : [from, Math.max(to + by, from)];
}

/** Bars on days: when projects or rows of a table start and end, beside each other. */
export function Timeline({ lanes, zoom, onMove, side = 240, tall = 40, label, empty }: TimelineProps) {
  const words = useWords();
  const { date, month } = useDays();
  const box = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const [drag, setDrag] = useState<{ id: string; grip: Grip; by: number } | null>(null);
  const day = wide[zoom];

  const bars = lanes.flatMap((lane) => lane.bars);
  const marks = bars
    .flatMap((bar) => [bar.start, bar.end, ...(bar.stops ?? []).map((stop) => stop.day)])
    .filter((d) => d !== undefined)
    .map((d) => dayDiff(d));
  // It starts on a Monday, a little before the first bar, and always shows today.
  const first = clamp(Math.min(-3, ...marks) - 4, -400, 0);
  const from = first - (dayOfWeek(isoDay(first)) - 1);
  const last = clamp(Math.max(10, ...marks) + 10, 14, 800);
  const days = Math.max(Math.ceil(980 / day), Math.ceil((last - from + 1) / 7) * 7);
  const today = -from * day;
  const mondays = Array.from({ length: Math.ceil(days / 7) }, (_, i) => i * 7);

  const months = useMemo(() => {
    const all: { at: number; days: number; name: string }[] = [];
    for (let i = 0; i < days; i++) {
      const iso = isoDay(from + i);
      const head = all.at(-1);
      if (head && !iso.endsWith("-01")) head.days++;
      else {
        const year = iso.slice(5, 7) === "01" || !i;
        all.push({ at: i, days: 1, name: year ? `${month(iso)} ${iso.slice(0, 4)}` : month(iso) });
      }
    }
    return all;
  }, [from, days, month]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: today stands a third from the left when the scale changes, and stays where somebody scrolled it to otherwise
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollLeft = Math.max(0, today - (el.clientWidth - side) * 0.32);
  }, [zoom]);

  const shift = (bar: TimelineBar, grip: Grip, by: number) => {
    if (!bar.start || !bar.end) return;
    const [start, end] = moved(bar, grip, by);
    onMove?.(bar.id, isoDay(start), isoDay(end));
  };
  const press = (bar: TimelineBar, grip: Grip) => (e: PointerEvent<HTMLElement>) => {
    dragged.current = false;
    if (!onMove || e.button) return;
    e.stopPropagation();
    const el = e.currentTarget;
    const x = e.clientX;
    let by = 0;
    const follow = (m: globalThis.PointerEvent) => {
      const next = Math.round((m.clientX - x) / day);
      if (next === by) return;
      by = next;
      dragged.current = true;
      setDrag({ id: bar.id, grip, by });
    };
    const stop = (keep: boolean) => () => {
      el.removeEventListener("pointermove", follow);
      el.removeEventListener("pointerup", drop);
      el.removeEventListener("pointercancel", leave);
      setDrag(null);
      if (keep && by) shift(bar, grip, by);
    };
    const drop = stop(true);
    const leave = stop(false);
    el.setPointerCapture(e.pointerId);
    el.addEventListener("pointermove", follow);
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", leave);
  };
  const nudge = (bar: TimelineBar) => (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by || !onMove) return;
    e.preventDefault();
    shift(bar, e.shiftKey ? "end" : "all", by);
  };

  const drawn = (bar: TimelineBar) => {
    const held = drag?.id === bar.id ? drag : null;
    const [start, end] = moved(bar, held?.grip ?? "all", held?.by ?? 0);
    const when = words.timeline.span(date(isoDay(start)), date(isoDay(end)));
    const line = `var(--cv-${bar.tone}-line)`;
    return (
      <div
        className="absolute top-1/2 -translate-y-1/2"
        style={{
          left: (start - from) * day + 2,
          width: Math.max(day, (end - start + 1) * day) - 4,
          height: Math.min(28, tall - 12),
        }}
      >
        <button
          type="button"
          onClick={() => {
            if (!dragged.current) bar.onOpen?.();
            dragged.current = false;
          }}
          onPointerDown={press(bar, "all")}
          onKeyDown={nudge(bar)}
          title={`${bar.name}: ${when}`}
          aria-label={`${bar.name}, ${when}${onMove ? `. ${words.timeline.keys}` : ""}`}
          className={cn(
            "relative flex h-full w-full items-center overflow-hidden rounded-badge px-2 text-left text-meta font-medium transition-shadow hover:shadow-xs",
            onMove && "cursor-grab touch-pan-y active:cursor-grabbing",
          )}
          style={{
            background: `var(--cv-${bar.tone})`,
            boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${line} 45%, transparent)${held ? ", var(--shadow-overlay)" : ""}`,
          }}
        >
          {bar.share !== undefined && (
            <span
              className="absolute inset-y-0 left-0 transition-[width] duration-slow"
              style={{
                width: `${bar.share * 100}%`,
                background: `color-mix(in oklab, ${line} 38%, transparent)`,
              }}
            />
          )}
        </button>
        {onMove &&
          (["start", "end"] as const).map((grip) => (
            <span
              key={grip}
              data-grip={grip}
              onPointerDown={press(bar, grip)}
              className={cn(
                "absolute inset-y-0 w-2.5 cursor-ew-resize touch-none",
                grip === "start" ? "-left-1" : "-right-1",
              )}
            >
              <span
                className="absolute inset-y-1.5 left-1 w-0.5 rounded-full opacity-0 group-hover/bar:opacity-100"
                style={{ background: line }}
              />
            </span>
          ))}
        {bar.stops?.map((stop) => (
          <span
            key={stop.id}
            role="img"
            title={`${stop.name}, ${date(stop.day)}`}
            aria-label={words.timeline.stop(stop.name, date(stop.day), Boolean(stop.done))}
            className={cn(
              "absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-tick border-[1.5px] border-foreground",
              stop.done ? "bg-foreground" : "bg-surface",
            )}
            style={{ left: (dayDiff(stop.day) - start + 0.5) * day }}
          />
        ))}
      </div>
    );
  };

  return (
    <section
      ref={box}
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the days scroll sideways, and the keyboard has to reach them
      tabIndex={0}
      className="ring-in relative h-full overflow-auto rounded-card border border-border bg-surface"
    >
      <div className="relative" style={{ width: side + days * day }}>
        <div className="sticky top-0 z-20 flex h-13 border-b border-border bg-surface">
          <div
            className="sticky left-0 z-20 shrink-0 border-r border-border bg-surface"
            style={{ width: side }}
          />
          <div className="relative flex-1">
            {months.map((head) => (
              <span
                key={head.at}
                className="absolute top-0 flex h-7 items-center overflow-hidden text-meta font-medium whitespace-nowrap"
                style={{ left: head.at * day, width: head.days * day }}
              >
                <span className="sticky pl-2" style={{ left: side }}>
                  {head.days * day > 46 ? head.name : ""}
                </span>
              </span>
            ))}
            {mondays.map((at, i) =>
              zoom === "quarters" && i % 2 ? null : (
                <span
                  key={at}
                  className="absolute top-7 text-tiny text-muted-foreground tabular-nums"
                  style={{ left: at * day + 8 }}
                >
                  {Number(isoDay(from + at).slice(8))}
                </span>
              ),
            )}
            <span
              className="absolute top-7 z-10 -translate-x-1/2 rounded-full bg-primary px-1.5 text-tiny font-medium text-primary-foreground"
              style={{ left: today + day / 2 }}
            >
              {words.days.today}
            </span>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-13 right-0 bottom-0 z-0"
          style={{ left: side }}
        >
          {mondays.map((at) => (
            <span key={at} className="absolute inset-y-0 w-px bg-border" style={{ left: at * day }} />
          ))}
          <span className="absolute inset-y-0 w-px bg-primary" style={{ left: today + day / 2 }} />
        </div>
        {lanes.map((lane) => (
          <div key={lane.id}>
            {lane.name && (
              <div className="relative flex h-9 items-center border-b border-border bg-background-sunken">
                <div className="sticky left-0 flex items-center gap-2 px-3 text-meta font-medium">
                  {lane.name}
                </div>
              </div>
            )}
            {lane.bars.map((bar) => (
              <div
                key={bar.id}
                className="group/bar relative flex border-b border-border last:border-b-0"
                style={{ height: tall }}
              >
                <button
                  type="button"
                  onClick={bar.onOpen}
                  className="sticky left-0 z-10 flex shrink-0 items-center gap-2 border-r border-border bg-surface px-3 text-left hover:bg-hover"
                  style={{ width: side }}
                >
                  {bar.mark}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{bar.name}</span>
                    {bar.note && (
                      <span className="block truncate text-meta text-muted-foreground">{bar.note}</span>
                    )}
                  </span>
                </button>
                <div className="relative flex-1">
                  {bar.start && bar.end ? (
                    drawn(bar)
                  ) : onMove ? (
                    <button
                      type="button"
                      onClick={() => onMove(bar.id, isoDay(0), isoDay(6))}
                      className="absolute top-1/2 h-7 -translate-y-1/2 rounded-badge border border-dashed border-input bg-surface px-2.5 text-meta text-muted-foreground hover:bg-hover hover:text-foreground"
                      style={{ left: today + 8 }}
                    >
                      {words.timeline.week}
                    </button>
                  ) : (
                    <span
                      className="absolute top-1/2 -translate-y-1/2 text-meta text-muted-foreground"
                      style={{ left: today + 14 }}
                    >
                      {words.timeline.none}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
        {!bars.length && (
          <div className="sticky left-0 grid min-h-40 w-[min(100%,100vw)] place-items-center p-6 text-muted-foreground">
            {empty}
          </div>
        )}
      </div>
    </section>
  );
}
