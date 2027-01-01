import { Fragment, useState } from "react";
import { type Habit, HabitTick, HabitTicks } from "../../src";
import { dayOfWeek, isoDay } from "../../src/lib/days";

export const about = { group: "Days and study", order: 1, height: 330, width: 900 } as const;
export const css = `
.two-habits { display: grid; grid-template-columns: 300px 420px; gap: 72px; align-items: start; font-size: 14px; }
.week { display: grid; grid-template-columns: 120px repeat(7, 36px); gap: 12px 8px; align-items: center; justify-items: center; }
.week > b { justify-self: start; font-weight: 500; }
.week > i { font-style: normal; font-size: 12px; color: var(--muted-foreground); }
.phone { width: 390px; overflow: hidden; padding: 0 16px; }
`;

const every = [1, 2, 3, 4, 5, 6, 7];
const today = dayOfWeek(isoDay());
/** Some days of the week, always with today among them, so the example shows the same whenever it is opened. */
const some = (...steps: number[]) => steps.map((step) => ((today - 1 + step) % 7) + 1);
const past = (days: number[], missed: number[]) =>
  Array.from({ length: 40 }, (_, i) => i)
    .filter((i) => days.includes(dayOfWeek(isoDay(-i))) && !missed.includes(i))
    .map((i) => isoDay(-i));
const start: Habit[] = [
  {
    id: "read",
    name: "Read for 20 minutes",
    icon: "i:book:blue",
    tone: "blue",
    days: every,
    done: past(every, [0, 5, 11, 12, 26]),
    streak: 4,
  },
  {
    id: "walk",
    name: "Walk before breakfast",
    icon: "i:sun:marigold",
    tone: "marigold",
    days: every,
    done: past(every, [2, 3, 9, 16, 17]),
    streak: 2,
  },
  {
    id: "water",
    name: "Water the balcony",
    icon: "i:leaf:green",
    tone: "green",
    days: some(0, 3, 4),
    done: past(some(0, 3, 4), [0, 14]),
    streak: 5,
  },
  {
    id: "veena",
    name: "Practise the veena",
    icon: "i:music:violet",
    tone: "violet",
    days: some(0, 2, 5),
    done: past(some(0, 2, 5), [0]),
    streak: 16,
  },
];

export default function Example() {
  const [habits, setHabits] = useState(start);
  const tick = (id: string, day: string) =>
    setHabits(
      habits.map((habit) => {
        if (habit.id !== id) return habit;
        const was = habit.done.includes(day);
        return {
          ...habit,
          done: was ? habit.done.filter((d) => d !== day) : [...habit.done, day],
          streak: day === isoDay() ? (habit.streak ?? 0) + (was ? -1 : 1) : habit.streak,
        };
      }),
    );
  const day = isoDay();
  const days = Array.from({ length: 7 }, (_, i) => isoDay(i - 6));
  return (
    <div className="two-habits">
      <HabitTicks habits={habits} day={day} onTick={tick} onAll={() => {}} />
      <div className="col">
        <div>
          <p className="cap">HabitTick, a week of three habits. A small dot is a day that wasn't planned</p>
          <div className="week">
            <i />
            {days.map((d) => (
              <i key={d}>{Number(d.slice(8))}</i>
            ))}
            {habits.slice(0, 3).map((habit) => (
              <Fragment key={habit.id}>
                <b>{habit.name}</b>
                {days.map((d) => (
                  <HabitTick key={d} habit={habit} day={d} onTick={tick} />
                ))}
              </Fragment>
            ))}
          </div>
        </div>
        <div>
          <p className="cap">On a phone, in a row above the day's note</p>
          <div className="phone">
            <HabitTicks row habits={habits} day={day} onTick={tick} onAll={() => {}} />
          </div>
        </div>
      </div>
    </div>
  );
}
