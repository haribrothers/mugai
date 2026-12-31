import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { isoDay, useDays } from "#lib/days";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { Kbd } from "#ui/kbd";
import { IconButton } from "./icon-button";

/** How many cards of a set are known well, being learned, and not seen yet. */
export type KnownCount = Record<"known" | "learning" | "new", number>;
const paints = { known: "bg-(--chart-1)", learning: "bg-(--chart-2)", new: "bg-track" } as const;
export interface KnownBarProps {
  count: KnownCount;
  className?: string;
}
/** How well a set is known, as one bar in up to three parts. */
export function KnownBar({ count, className }: KnownBarProps) {
  const words = useWords();
  const parts = (["known", "learning", "new"] as const).filter((part) => count[part]);
  return (
    <div className={className}>
      <div className="flex h-2.5 gap-0.5" aria-hidden="true">
        {parts.map((part) => (
          <span
            key={part}
            className={cn(
              "rounded-tick transition-[flex-grow] duration-slow first:rounded-l-full last:rounded-r-full",
              paints[part],
            )}
            style={{ flexGrow: count[part], flexBasis: 0 }}
          />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-meta">
        {parts.map((part) => (
          <li key={part} className="flex items-center gap-2">
            <span className={cn("size-2 rounded-mark", paints[part])} />
            {words.study.known[part]}
            <span className="text-muted-foreground tabular-nums">{count[part]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const answers = ["again", "hard", "good", "easy"] as const;
export type StudyAnswer = (typeof answers)[number];

export interface StudyCard {
  id: string;
  front: string;
  back: string;
  /** In how many days it comes back after each answer. 0 is once more in this round. */
  next: Record<StudyAnswer, number>;
}
export interface StudyEnd {
  /** How many were known at the first look. */
  right: number;
  /** How well the whole set is known now. */
  count: KnownCount;
  /** The cards that need another look, with the days until each comes back. */
  again: readonly { id: string; front: string; back: string; days: number }[];
  /** How many cards come back on which day. The next 14 days are drawn. */
  coming: Readonly<Record<string, number>>;
  /** How many more could be studied now. */
  left?: number;
  onMore?: () => void;
  onToday?: () => void;
}
export interface StudyReviewProps {
  /** The card that is asked now. Nothing at the end of the round. */
  card?: StudyCard;
  /** How many cards of the round are done. */
  at: number;
  /** How many the round has. 0 when there is nothing to study. */
  total: number;
  onAnswer: (answer: StudyAnswer) => void;
  /** Stops, or goes back to the set at the end. */
  onLeave: () => void;
  /** What the end of the round shows. */
  end?: StudyEnd;
  /** With nothing to study: the day the next card comes back. */
  soonest?: string;
}
/** Study cards, one at a time. The answer stays hidden until it is asked for. */
export function StudyReview({ card, at, total, onAnswer, onLeave, end, soonest }: StudyReviewProps) {
  const words = useWords();
  const { date } = useDays();
  const says = words.study;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = card?.id;
  // The answer belongs to one card at one place in the round, so it shuts when either changes.
  const turn = `${id}:${at}`;
  const [shown, setShown] = useState(turn);
  if (shown !== turn) {
    setShown(turn);
    setOpen(false);
  }
  const say = (answer: StudyAnswer) => {
    setOpen(false);
    onAnswer(answer);
    box.current?.focus({ preventScroll: true });
  };

  const onKey = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement;
    if (e.metaKey || e.ctrlKey || e.altKey || el.closest?.("input, textarea, select")) return;
    if (document.querySelector("[role=dialog], [role=menu]")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      onLeave();
      return;
    }
    if (!card) return;
    const answer = answers[Number(e.key) - 1];
    if (e.key === " " && !el.closest?.("button:not([data-card])")) {
      e.preventDefault();
      setOpen(!open);
    } else if (e.key === "Enter" && !open && !el.closest?.("button")) {
      e.preventDefault();
      setOpen(true);
    } else if (answer && open) {
      e.preventDefault();
      say(answer);
    }
  };
  const key = useRef(onKey);
  key.current = onKey;
  useEffect(() => {
    const listen = (e: KeyboardEvent) => key.current(e);
    addEventListener("keydown", listen);
    return () => removeEventListener("keydown", listen);
  }, []);
  useEffect(() => {
    if (id) box.current?.focus({ preventScroll: true });
  }, [id]);

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex h-13 shrink-0 items-center gap-4 px-5 max-md:px-3">
        <IconButton label={says.stop} onClick={onLeave}>
          <X size={17} />
        </IconButton>
        <div
          role="progressbar"
          aria-label={says.progress}
          aria-valuemin={0}
          aria-valuemax={Math.max(1, total)}
          aria-valuenow={total ? at : 1}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-track"
        >
          <span
            className="block h-full rounded-full bg-primary transition-[width] duration-slow"
            style={{ width: `${total ? (at / total) * 100 : 100}%` }}
          />
        </div>
        <span className="w-14 text-right text-meta text-muted-foreground tabular-nums">
          {card ? says.at(at + 1, total) : says.done}
        </span>
      </div>
      {!total && (
        <div className="grid flex-1 place-items-center p-6 text-center">
          <div>
            <p className="text-heading font-semibold">{says.nothing}</p>
            <p className="mt-1 text-muted-foreground">
              {soonest ? says.soonest(date(soonest, { weekday: "long", month: "long" })) : says.add}
            </p>
            <Button size="sm" variant="secondary" className="mt-5" onClick={onLeave}>
              {says.back}
            </Button>
          </div>
        </div>
      )}
      {total > 0 && !card && end && <End end={end} total={total} onLeave={onLeave} />}
      {card && (
        <div className="flex min-h-0 flex-1 flex-col items-center px-6 pb-8 max-md:px-4 max-md:pb-4">
          <div
            ref={box}
            tabIndex={-1}
            className="ring-in grid min-h-0 w-full max-w-[680px] flex-1 place-items-center overflow-y-auto py-4 outline-none"
          >
            <button
              key={turn}
              type="button"
              data-card=""
              aria-expanded={open}
              onClick={() => setOpen(!open)}
              className="mg-rise relative flex min-h-[300px] w-full flex-col justify-center rounded-overlay border border-border bg-surface px-10 py-12 text-center shadow-xs transition-shadow hover:shadow-overlay max-md:min-h-[54dvh] max-md:px-6"
            >
              <span className="text-title leading-snug font-semibold text-balance">{card.front}</span>
              {open ? (
                <span
                  className="mg-rise mt-7 border-t border-border pt-7 text-heading leading-relaxed whitespace-pre-line"
                  aria-live="polite"
                >
                  {card.back}
                </span>
              ) : (
                <span className="mt-8 text-meta text-muted-foreground">
                  <span className="max-md:hidden">{says.say}</span>
                  <span className="md:hidden">{says.tap}</span>
                </span>
              )}
            </button>
          </div>
          <div className="flex min-h-[74px] w-full max-w-[680px] shrink-0 items-end">
            {open ? (
              <div role="group" aria-label={says.how} className="mg-rise grid w-full grid-cols-4 gap-2">
                {answers.map((answer, i) => {
                  const main = answer === "good";
                  return (
                    <button
                      key={answer}
                      type="button"
                      onClick={() => say(answer)}
                      className={cn(
                        "flex h-16 flex-col items-center justify-center gap-0.5 rounded-card border transition-colors duration-fast active:scale-[0.98]",
                        main
                          ? "border-primary bg-primary text-primary-foreground hover:bg-primary-hover"
                          : "border-input bg-surface hover:border-input-hover hover:bg-hover",
                      )}
                    >
                      <span className="flex items-center gap-2 font-semibold">
                        {says.answers[answer]}
                        <span
                          aria-hidden="true"
                          className={cn(
                            "rounded-tick border px-1 text-tiny font-normal max-md:hidden",
                            main ? "border-current opacity-80" : "border-border text-muted-foreground",
                          )}
                        >
                          {i + 1}
                        </span>
                      </span>
                      <span className={cn("text-meta", main ? "opacity-85" : "text-muted-foreground")}>
                        {says.inDays(card.next[answer])}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <Button className="h-12 w-full" onClick={() => setOpen(true)}>
                {says.show}
                <span className="ml-2 max-md:hidden">
                  <Kbd keys={["Space"]} />
                </span>
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** What went well, what to look at again, and how many come back on which day. */
function End({ end, total, onLeave }: { end: StudyEnd; total: number; onLeave: () => void }) {
  const words = useWords();
  const { date, weekday } = useDays();
  const says = words.study;
  const days = Array.from({ length: 14 }, (_, i) => {
    const day = isoDay(i + 1);
    return { day, count: end.coming[day] ?? 0 };
  });
  const most = Math.max(1, ...days.map((d) => d.count));
  const some = days.filter((d) => d.count);
  return (
    <div className="flex-1 overflow-y-auto px-6 pb-16 max-md:px-4">
      <div className="mg-rise mx-auto grid max-w-[620px] gap-8 pt-8">
        <div>
          <h1 className="text-display leading-tight">
            {end.right === total ? says.knewAll : says.knew(end.right, total)}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {end.again.length ? says.needs(end.again.length) : says.later}
          </p>
        </div>
        <KnownBar count={end.count} />
        {end.again.length > 0 && (
          <section>
            <h2 className="mb-2 font-semibold">{says.again}</h2>
            <ul className="overflow-hidden rounded-card border border-border bg-surface">
              {end.again.map((card) => (
                <li
                  key={card.id}
                  className="flex items-start gap-4 border-b border-border px-4 py-3 last:border-b-0"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{card.front}</span>
                    <span className="block whitespace-pre-line text-muted-foreground">{card.back}</span>
                  </span>
                  <span className="shrink-0 text-meta text-muted-foreground">{says.inDays(card.days)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h2 className="mb-3 font-semibold">{says.coming}</h2>
          <div
            className="flex h-28 items-end gap-1.5"
            role="img"
            aria-label={some.map((d) => `${date(d.day)}: ${says.cards(d.count)}`).join(", ") || says.free}
          >
            {days.map((d, i) => (
              <div
                key={d.day}
                title={`${date(d.day, { weekday: "long" })}: ${says.cards(d.count)}`}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
              >
                <span className={cn("text-tiny tabular-nums", !d.count && "invisible")}>{d.count}</span>
                <span
                  className={cn(
                    "mg-fade w-full max-w-7 rounded-t-badge",
                    d.count ? "bg-(--chart-1)" : "bg-track",
                  )}
                  style={{
                    height: d.count ? `${(d.count / most) * 62}%` : 2,
                    animationDelay: `${i * 25}ms`,
                  }}
                />
                <span className="text-tiny text-muted-foreground">{weekday(d.day).slice(0, 2)}</span>
              </div>
            ))}
          </div>
        </section>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={onLeave}>
            {says.back}
          </Button>
          {Boolean(end.left) && end.onMore && (
            <Button size="sm" variant="secondary" onClick={end.onMore}>
              {says.more(end.left ?? 0)}
            </Button>
          )}
          {end.onToday && (
            <Button size="sm" variant="ghost" onClick={end.onToday}>
              {says.today}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
