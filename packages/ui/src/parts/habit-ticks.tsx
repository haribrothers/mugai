import { Check, ChevronRight, Flame, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { dayOfWeek, isoDay, useDays } from "#lib/days";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { Glyph } from "./glyph";

export interface Habit {
  id: string;
  /** What to do, as a small sentence: "Walk before breakfast". */
  name: string;
  icon: string;
  /** One of the paints. */
  tone: string;
  /** The days of the week it is planned for. 1 is Monday. */
  days: readonly number[];
  /** The days it was done, as 2026-12-28. */
  done: readonly string[];
  /** How many times in a row it was done, counting only planned days. */
  streak?: number;
}
const planned = (habit: Habit, day: string) => habit.days.includes(dayOfWeek(day));
const filled = (tone: string) => ({
  background: `var(--cv-${tone})`,
  borderColor: `var(--cv-${tone}-line)`,
  color: `var(--cv-${tone}-ink)`,
});

export interface HabitTickProps {
  habit: Habit;
  /** As 2026-12-28. A day that hasn't come can't be ticked. */
  day: string;
  onTick: (id: string, day: string) => void;
  /** In px: 24 beside a note, 28 in a week, 36 on a phone. Default: 28. */
  size?: number;
  className?: string;
}
/** One day of one habit. It fills with the habit's own colour when it is done. */
export function HabitTick({ habit, day, onTick, size = 28, className }: HabitTickProps) {
  const words = useWords();
  const { date } = useDays();
  const on = habit.done.includes(day);
  const want = planned(habit, day);
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={day > isoDay()}
      aria-label={words.habits.day(habit.name, date(day, { weekday: "long", month: "long" }), want)}
      onClick={() => onTick(habit.id, day)}
      className={cn(
        "reach group/tick relative grid shrink-0 place-items-center rounded-full border transition-[background-color,border-color,scale] duration-fast enabled:active:scale-90",
        !on &&
          (want
            ? "border-input enabled:hover:border-input-hover enabled:hover:bg-hover"
            : "border-transparent enabled:hover:border-input"),
        className,
      )}
      style={{ width: size, height: size, ...(on && filled(habit.tone)) }}
    >
      {on ? (
        <Check size={size * 0.5} strokeWidth={3} className="mg-pop" />
      ) : (
        !want && <span className="size-1 rounded-full bg-input group-hover/tick:opacity-0" />
      )}
    </button>
  );
}

function HabitPill({ habit, day, onTick }: Pick<HabitTickProps, "habit" | "day" | "onTick">) {
  const on = habit.done.includes(day);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onTick(habit.id, day)}
      className="flex min-h-touch-min shrink-0 items-center gap-2 rounded-full border border-input pr-4 pl-2 transition-colors duration-fast"
      style={on ? filled(habit.tone) : undefined}
    >
      <span className="grid size-7 place-items-center">
        {on ? <Check size={16} strokeWidth={3} className="mg-pop" /> : <Glyph icon={habit.icon} size={18} />}
      </span>
      <span className="whitespace-nowrap">{habit.name}</span>
    </button>
  );
}

const Side = ({ title, to, children }: { title: string; to?: ReactNode; children: ReactNode }) => (
  <section>
    <div className="mb-2 flex h-6 items-center">
      <h2 className="flex-1 font-semibold">{title}</h2>
      {to}
    </div>
    {children}
  </section>
);

export interface HabitTicksProps {
  habits: readonly Habit[];
  day: string;
  onTick: (id: string, day: string) => void;
  /** Opens the page with every habit. */
  onAll: () => void;
  /** Starts the first habit. */
  onStart?: () => void;
  /** On a phone: pills in a row above the day's note. */
  row?: boolean;
}
/** The day's habits, beside its note or in a row above it. */
export function HabitTicks({ habits, day, onTick, onAll, onStart, row }: HabitTicksProps) {
  const words = useWords();
  const list = habits.filter((habit) => planned(habit, day));
  const done = list.filter((habit) => habit.done.includes(day)).length;
  if (!habits.length)
    return row ? null : (
      <Side title={words.habits.title}>
        <p className="text-muted-foreground">{words.habits.none}</p>
        {onStart && (
          <Button
            size="sm"
            variant="secondary"
            className="mt-3"
            startIcon={<Plus size={14} />}
            onClick={onStart}
          >
            {words.habits.start}
          </Button>
        )}
      </Side>
    );
  if (row)
    return (
      <div
        role="group"
        aria-label={words.habits.title}
        className="no-bar -mx-4 flex gap-2 overflow-x-auto px-4"
      >
        {list.map((habit) => (
          <HabitPill key={habit.id} habit={habit} day={day} onTick={onTick} />
        ))}
        <button
          type="button"
          onClick={onAll}
          className="flex min-h-touch-min shrink-0 items-center rounded-full px-3 text-meta text-muted-foreground"
        >
          {words.habits.week}
        </button>
      </div>
    );
  const all = (
    <button
      type="button"
      onClick={onAll}
      aria-label={list.length ? words.habits.allDone(done, list.length) : undefined}
      className="reach -mr-1 flex items-center gap-0.5 rounded-badge pr-0.5 pl-1.5 text-meta text-muted-foreground hover:text-foreground"
    >
      {list.length ? words.habits.done(done, list.length) : words.habits.all}
      <ChevronRight size={14} aria-hidden="true" />
    </button>
  );
  return (
    <Side title={words.habits.title} to={all}>
      {list.length ? (
        <ul className="-mx-2">
          {list.map((habit) => {
            const streak = habit.streak ?? 0;
            return (
              <li
                key={habit.id}
                className="flex min-h-10 items-center gap-2.5 rounded-control px-2 hover:bg-hover"
              >
                <HabitTick habit={habit} day={day} size={24} onTick={onTick} />
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate transition-colors",
                    habit.done.includes(day) && "text-muted-foreground",
                  )}
                >
                  {habit.name}
                </span>
                {streak > 1 && (
                  <span
                    title={words.habits.streak(streak)}
                    className="flex items-center gap-1 text-meta text-muted-foreground tabular-nums"
                  >
                    <Flame size={13} aria-hidden="true" />
                    <span aria-hidden="true">{streak}</span>
                    <span className="sr-only">{words.habits.streak(streak)}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground">{words.habits.free}</p>
      )}
    </Side>
  );
}
