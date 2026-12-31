import { useState } from "react";
import { CanvasBoard, CanvasComment, CanvasComments, type CanvasMessage, type CanvasThing } from "../../src";

export const about = { group: "Canvas", order: 6, height: 580, width: 960 } as const;

interface Talk {
  id: string;
  /** Without a place it is about the whole canvas. */
  at?: { x: number; y: number; where: string };
  messages: CanvasMessage[];
  resolved?: boolean;
}
const start: Talk[] = [
  {
    id: "bank",
    at: { x: 178, y: 74, where: "On Payments" },
    messages: [
      { by: "Ravi Menon", text: "What happens when the bank is slow?", when: "5 h ago" },
      { by: "Asha Kumar", text: "We hold the order for two minutes, then ask again.", when: "2 h ago" },
    ],
  },
  {
    id: "ready",
    messages: [{ by: "Meera Iyer", text: "Ready to show the kitchen on Monday.", when: "yesterday" }],
  },
  {
    id: "timer",
    at: { x: 178, y: 264, where: "On Kitchen screen" },
    messages: [{ by: "Meera Iyer", text: "Make the timer bigger.", when: "yesterday" }],
  },
  {
    id: "refunds",
    at: { x: 330, y: 372, where: "In Order and pay" },
    messages: [{ by: "Asha Kumar", text: "Add refunds here?", when: "3 days ago" }],
    resolved: true,
  },
];
const drawn: CanvasThing[] = [
  { id: "frame", type: "frame", x: 0, y: 0, w: 800, h: 400, title: "Order and pay", fill: "paper" },
  { id: "pay", type: "shape", shape: "round", x: 24, y: 70, text: "Payments", fill: "green" },
  { id: "screen", type: "shape", shape: "round", x: 24, y: 260, text: "Kitchen screen", fill: "marigold" },
];
function Example() {
  const [talks, setTalks] = useState(start);
  const [picked, setPicked] = useState(["bank"]);
  const change = (id: string, more: (t: Talk) => Partial<Talk>) =>
    setTalks((was) => was.map((t) => (t.id === id ? { ...t, ...more(t) } : t)));
  const remove = (id: string) => setTalks((was) => was.filter((t) => t.id !== id));
  const pins = talks.flatMap((t): CanvasThing[] =>
    t.at
      ? [
          {
            id: t.id,
            type: "other",
            layer: "over",
            name: "",
            x: t.at.x,
            y: t.at.y - 32,
            draw: ({ picked: open, pick }) => (
              <CanvasComment
                messages={t.messages}
                resolved={t.resolved}
                open={open}
                onOpen={pick}
                onReply={(text) =>
                  change(t.id, ({ messages }) => ({
                    messages: [...messages, { by: "Asha Kumar", text, when: "just now" }],
                  }))
                }
                onSettle={(resolved) => change(t.id, () => ({ resolved }))}
                onDelete={(i) =>
                  i
                    ? change(t.id, ({ messages }) => ({ messages: messages.filter((_, k) => k !== i) }))
                    : remove(t.id)
                }
                mayDelete={(i) => i === 0}
              />
            ),
          },
        ]
      : [],
  );
  return (
    <div
      className="overflow-hidden border border-border"
      style={{ height: 540, borderRadius: "var(--radius-card)" }}
    >
      <CanvasBoard
        label="Order and pay"
        things={[...drawn, ...pins]}
        lines={[{ id: "paid", from: "pay", to: "screen", text: "paid" }]}
        picked={picked}
        onPick={setPicked}
        aside
      >
        <CanvasComments
          threads={talks.map((t) => ({
            id: t.id,
            by: t.messages[0]?.by ?? "",
            when: t.messages[0]?.when ?? "",
            text: t.messages[0]?.text ?? "",
            where: t.at?.where,
            replies: t.messages.length - 1,
            last: t.messages.at(-1)?.when,
            settled: t.resolved,
          }))}
          at={picked[0]}
          onGo={(id) => setPicked([id])}
          onClose={() => {}}
          onPin={() => {}}
          onAdd={(text) =>
            setTalks((was) => [
              { id: text, messages: [{ by: "Asha Kumar", text, when: "just now" }] },
              ...was,
            ])
          }
          onSettle={(id, resolved) => change(id, () => ({ resolved }))}
          onDelete={remove}
          className="absolute top-[60px] right-3 bottom-[60px] z-10"
        />
      </CanvasBoard>
    </div>
  );
}
export default Example;
