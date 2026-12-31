import { useMemo } from "react";
import { useWords } from "#lib/words";

const two = (n: number) => String(n).padStart(2, "0");
/** A day such as 2026-12-28 means that day here, not midnight in London. */
export function dayDate(day: string): Date {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}
/** Today, or a day so many days from it or from another one, as 2026-12-28. */
export function isoDay(offset = 0, from: Date | string = new Date()): string {
  const start = typeof from === "string" ? dayDate(from) : from;
  const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
/** How many days a day is from another one, or from today. */
export const dayDiff = (day: string, from = isoDay()): number =>
  Math.round((dayDate(day).getTime() - dayDate(from).getTime()) / 86_400_000);
/** 1 is Monday. */
export const dayOfWeek = (day: string) => ((dayDate(day).getDay() + 6) % 7) + 1;
/** Seconds as minutes and seconds: 1:34. */
export const mmss = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${two(Math.floor(Math.max(0, seconds) % 60))}`;

export interface DateLook {
  month?: "short" | "long";
  weekday?: "short" | "long";
  year?: boolean;
}
/** Days in words, in the language in use. */
export function useDays() {
  const { days } = useWords();
  return useMemo(() => {
    const date = (day: string, look: DateLook = {}) =>
      dayDate(day).toLocaleDateString(days.locale, {
        day: "numeric",
        month: look.month ?? "short",
        weekday: look.weekday,
        year: look.year ? "numeric" : undefined,
      });
    const weekday = (day: string, length: "short" | "long" = "short") =>
      dayDate(day).toLocaleDateString(days.locale, { weekday: length });
    const month = (day: string, length: "short" | "long" = "long") =>
      dayDate(day).toLocaleDateString(days.locale, { month: length });
    /** When something is due, as near as it is: Today, Tue, 14 Jan. */
    const due = (day: string) => {
      const n = dayDiff(day);
      if (n === 0) return days.today;
      if (n === 1) return days.tomorrow;
      if (n === -1) return days.yesterday;
      if (n < 0) return days.late(-n);
      return n < 7 ? weekday(day) : date(day);
    };
    return { date, weekday, month, due };
  }, [days]);
}
