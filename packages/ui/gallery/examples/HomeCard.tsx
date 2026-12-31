import { Activity, CalendarClock, FolderKanban, NotebookPen, TrendingUp } from "lucide-react";
import { type ReactNode, useState } from "react";
import {
  Avatar,
  CardLink,
  CardList,
  CardNote,
  type CardSize,
  Glyph,
  HomeCard,
  type HomeCardMove,
  HomeCards,
  PriorityMark,
  StateMark,
} from "../../src";
import { isoDay, useDays } from "../../src/lib/days";
import { projects, states } from "../data";

export const about = { group: "Content", order: 1, height: 680, width: 1040 } as const;
/* Rows are taller in Night garden and Studio than in Quiet. */
export const css = `
.tall { min-height: 632px; align-content: start; }
`;

const line = "flex w-full items-center gap-2.5 rounded-control px-2 text-left hover:bg-hover";
const issues = [
  { key: "ORD-42", title: "Cache the menu catalogue in Redis", doing: true, priority: 2, due: 1 },
  { key: "FES-50", title: "Load test for festival traffic", priority: 1, due: 2 },
  { key: "ORD-45", title: "Write the runbook for a stuck orders queue", priority: 3, due: 3 },
  { key: "ORD-53", title: "Ring an alarm when the queue passes 200", priority: 2, due: 4 },
  { key: "FES-59", title: "Spare printer for the dosa station", doing: true, priority: 2, due: 5 },
];
function Due() {
  const { due } = useDays();
  const [done, setDone] = useState<string[]>([]);
  const [todo, doing, finished] = [states[2], states[3], states[5]];
  if (!todo || !doing || !finished) return null;
  return (
    <CardList>
      {issues.map((issue) => {
        const state = done.includes(issue.key) ? finished : issue.doing ? doing : todo;
        return (
          <li key={issue.key} className={`${line} h-9 pointer-coarse:h-touch-min`}>
            <button
              type="button"
              aria-label={`Finish ${issue.title}`}
              title="Mark as done"
              onClick={() => setDone([...done, issue.key])}
              className="-mx-1 grid size-6 shrink-0 place-items-center rounded-full hover:bg-muted-hover"
            >
              <StateMark state={state} part={state === doing ? 0.35 : undefined} size={15} />
            </button>
            <a href={`#${issue.key}`} className="flex h-full min-w-0 flex-1 items-center gap-2.5">
              <span className="w-14 shrink-0 text-meta text-muted-foreground tabular-nums">{issue.key}</span>
              <span className="truncate">{issue.title}</span>
            </a>
            <span className="shrink-0 text-muted-foreground">
              <PriorityMark priority={issue.priority} />
            </span>
            <span className="w-[84px] shrink-0 text-right text-meta text-muted-foreground tabular-nums">
              {due(isoDay(issue.due))}
            </span>
          </li>
        );
      })}
    </CardList>
  );
}
function Projects() {
  const counts = [
    [1, 11],
    [1, 5],
    [0, 4],
  ];
  return (
    <ul className="-mx-2 grid min-h-0 flex-1 auto-rows-fr">
      {projects.map(({ id, name, icon }, i) => {
        const [done = 0, all = 1] = counts[i] ?? [];
        return (
          <li key={id} className="min-h-11">
            <a
              href={`#${id}`}
              className="flex h-full flex-col justify-center gap-2 rounded-control px-2 hover:bg-hover"
            >
              <span className="flex items-center gap-2">
                <Glyph icon={icon} size={16} />
                <span className="truncate font-medium">{name}</span>
                <span className="ml-auto text-meta text-muted-foreground tabular-nums">
                  {done} of {all}
                </span>
              </span>
              <span className="block h-1.5 overflow-hidden rounded-full bg-track">
                <span
                  className="block h-full rounded-full bg-(--chart-1)"
                  style={{ width: `${(done / all) * 100}%` }}
                />
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
function Cycle() {
  const total = 18;
  const days = 14;
  const done = [0, 0, 0, 3, 3, 3, 3, 3, 3, 3, 3];
  const today = done.length - 1;
  const x = (day: number) => (day / days) * 100;
  const y = (points: number) => 100 - (points / total) * 94;
  const path = done.map((points, day) => `${day ? "L" : "M"}${x(day)} ${y(points)}`).join("");
  const wide = { vectorEffect: "non-scaling-stroke" } as const;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-baseline gap-2">
        <span className="text-large leading-8 font-semibold tabular-nums">3</span>
        <span className="text-muted-foreground">of {total} points</span>
      </div>
      <div
        className="relative mt-2 min-h-0 flex-1"
        role="img"
        aria-label={`3 of ${total} points done, 3 days left`}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          aria-hidden="true"
        >
          <line x1={0} x2={100} y1={100} y2={100} stroke="var(--border)" {...wide} />
          <line
            x1={0}
            y1={100}
            x2={100}
            y2={y(total)}
            stroke="var(--muted-foreground)"
            strokeWidth={1.5}
            strokeDasharray="6 4"
            opacity={0.6}
            {...wide}
          />
          <path d={`${path}L${x(today)} 100L0 100Z`} fill="var(--chart-1)" opacity={0.12} />
          <path
            d={path}
            fill="none"
            stroke="var(--chart-1)"
            strokeWidth={2}
            strokeLinejoin="round"
            {...wide}
          />
        </svg>
        <span
          className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-1) ring-2 ring-surface"
          style={{ left: `${x(today)}%`, top: `${y(3)}%` }}
        />
      </div>
      <div className="mt-2.5 flex items-center gap-3 text-meta text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-3 bg-(--chart-1)" />
          Done
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 border-t-[1.5px] border-dashed border-muted-foreground" />
          Steady pace
        </span>
        <span className="ml-auto">3 days left</span>
      </div>
    </div>
  );
}
const news = [
  {
    who: "Ravi Menon",
    did: "mentioned you in",
    what: "Retry failed UPI payments",
    when: "1 h ago",
    fresh: true,
  },
  { who: "Ravi Menon", did: "commented on", what: "Order architecture", when: "4 h ago", fresh: true },
  { who: "Meera Iyer", did: "voted in", what: "Festival day pre-mortem", when: "9 h ago", fresh: true },
  { who: "Meera Iyer", did: "posted an update on", what: "Kitchen display", when: "5 days ago" },
];
const News = () => (
  <CardList>
    {news.map(({ who, did, what, when, fresh }) => (
      <li key={what}>
        <a href="#news" className={`${line} items-start py-1.5`}>
          <Avatar name={who} size="xs" />
          <span className="min-w-0 flex-1 leading-snug">
            <span className="font-medium">{who.split(" ")[0]}</span>{" "}
            <span className="text-muted-foreground">{did}</span> {what}
            <span className="block text-meta text-muted-foreground">{when}</span>
          </span>
          {fresh && (
            <span className="mt-1.5 size-1.5 rounded-full bg-marigold">
              <span className="sr-only">New</span>
            </span>
          )}
        </a>
      </li>
    ))}
  </CardList>
);

const kinds = {
  due: {
    name: "Due next",
    icon: CalendarClock,
    like: "issue",
    action: <CardLink href="#issues">Issues</CardLink>,
    body: <Due />,
  },
  progress: { name: "Projects", icon: FolderKanban, like: "page", action: null, body: <Projects /> },
  cycle: { name: "This cycle", icon: TrendingUp, like: "page", action: null, body: <Cycle /> },
  note: { name: "Sticky note", icon: NotebookPen, like: "issue", action: null, body: null },
  activity: { name: "Activity", icon: Activity, like: "pad", action: null, body: <News /> },
} as const;
interface Card {
  id: keyof typeof kinds;
  size: CardSize;
}

/** Home's grid: twelve columns, and rows of one height. */
function Cards({ start, arranging }: { start: Card[]; arranging: boolean }) {
  const [cards, setCards] = useState(start);
  const [note, setNote] = useState("Menu tasting at 4. Bring the printed tickets.");
  const draw = (id: string, move: HomeCardMove): ReactNode => {
    const card = cards.find((one) => one.id === id);
    if (!card) return null;
    const { body, ...kind } = kinds[card.id];
    return (
      <HomeCard
        key={id}
        id={id}
        {...kind}
        {...move}
        size={card.size}
        sticky={card.id === "note"}
        arranging={arranging}
        onArrange={() => {}}
        onSize={(size) => setCards((was) => was.map((one) => (one.id === id ? { ...one, size } : one)))}
        onRemove={() => setCards((was) => was.filter((one) => one.id !== id))}
      >
        {body ?? <CardNote value={note} onChange={setNote} />}
      </HomeCard>
    );
  };
  return (
    <HomeCards
      cards={cards.map(({ id }) => ({ id, name: kinds[id].name }))}
      arranging={arranging}
      onOrder={(ids) => setCards((was) => ids.flatMap((id) => was.find((one) => one.id === id) ?? []))}
      draw={draw}
    />
  );
}
export default function Example() {
  return (
    <div className="col tall">
      <div>
        <p className="cap">A wide card and a small one fill a row</p>
        <Cards
          arranging={false}
          start={[
            { id: "due", size: "m" },
            { id: "progress", size: "s" },
          ]}
        />
      </div>
      <div>
        <p className="cap">While the cards are arranged: pick a size, or take a card away</p>
        <Cards
          arranging
          start={[
            { id: "cycle", size: "s" },
            { id: "note", size: "s" },
            { id: "activity", size: "s" },
          ]}
        />
      </div>
    </div>
  );
}
