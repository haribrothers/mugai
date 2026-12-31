import { useState } from "react";
import { KnownBar, type StudyAnswer, type StudyCard, StudyReview } from "../../src";
import { isoDay } from "../../src/lib/days";

export const about = { group: "Days and study", order: 2, height: 680, width: 900 } as const;
export const css = `
.study { width: 852px; height: 520px; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); }
.known { width: 420px; font-size: 14px; }
`;

const days = [0, 1, 3, 7, 16, 35, 80] as const;
const nextStep = (step: number, answer: StudyAnswer) =>
  answer === "again"
    ? 0
    : Math.min(6, answer === "hard" ? Math.max(1, step) : step + (answer === "good" ? 1 : 2));
const inDays = (step: number, answer: StudyAnswer) => days[nextStep(step, answer)] ?? 0;
const cards = (
  [
    [
      "What does Raft make a group of computers agree on?",
      "One list of changes, in the same order, even when some of them stop.",
      3,
    ],
    [
      "What are the three jobs in Raft?",
      "1. Pick a leader\n2. The leader copies each change to the others\n3. A change counts once most of them have it",
      2,
    ],
    ["When does a change count?", "Once more than half of the computers have written it down.", 1],
    [
      "Why an odd number of computers?",
      "An extra one that makes it even adds cost, but not one more failure that you can survive.",
      2,
    ],
    ["What starts an election?", "A follower that hears nothing from the leader for a while.", 1],
    [
      "How do we stop two leaders from both winning?",
      "Each computer votes once in a term, and a leader needs more than half of the votes.",
      0,
    ],
    ["What is a term?", "A number that only goes up. Each election starts a new one.", 0],
  ] as const
).map(
  ([front, back, step], i): StudyCard => ({
    id: String(i),
    front,
    back,
    next: {
      again: inDays(step, "again"),
      hard: inDays(step, "hard"),
      good: inDays(step, "good"),
      easy: inDays(step, "easy"),
    },
  }),
);

export default function Example() {
  const [queue, setQueue] = useState(cards);
  const [said, setSaid] = useState<Record<string, StudyAnswer>>({});
  const [card] = queue;
  const answer = (a: StudyAnswer) => {
    if (!card) return;
    setQueue([...queue.slice(1), ...(a === "again" ? [card] : [])]);
    setSaid({ [card.id]: a, ...said });
  };
  const over = () => {
    setQueue(cards);
    setSaid({});
  };
  return (
    <div className="col">
      <div>
        <p className="cap">Say the answer to yourself, then press the card or Space</p>
        <div className="study">
          <StudyReview
            card={card}
            at={cards.length - queue.length}
            total={cards.length}
            onAnswer={answer}
            onLeave={over}
            end={{
              right: Object.values(said).filter((a) => a !== "again").length,
              count: { known: 4, learning: 7, new: 0 },
              again: cards
                .filter((c) => said[c.id] === "again" || said[c.id] === "hard")
                .map((c) => ({ ...c, days: 1 })),
              coming: { [isoDay(1)]: 2, [isoDay(3)]: 3, [isoDay(7)]: 4, [isoDay(9)]: 1 },
              onToday: over,
            }}
          />
        </div>
      </div>
      <div className="known">
        <p className="cap">KnownBar, how well a whole set is known</p>
        <KnownBar count={{ known: 2, learning: 7, new: 2 }} />
      </div>
    </div>
  );
}
