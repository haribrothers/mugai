import { useState } from "react";
import { PageComments, type PageTalk } from "../../src";

export const about = { group: "Working together", order: 3, height: 640, width: 400 } as const;

const start: PageTalk[] = [
  {
    id: "t1",
    quote: "two thirds of those succeed on a second try",
    messages: [
      {
        id: "a",
        by: "Joseph Pinto",
        when: "5 h ago",
        text: "Is that measured over a whole month? The bank's own report says half.",
      },
      {
        id: "b",
        by: "Asha Kumar",
        when: "4 h ago",
        text: "November only. I'll put the months beside each other.",
        own: true,
      },
      {
        id: "c",
        by: "Joseph Pinto",
        when: "50 min ago",
        text: "Thank you. Then I can use it in the accounts.",
      },
    ],
  },
  {
    id: "t2",
    quote: "8 and 30 seconds",
    messages: [
      {
        id: "d",
        by: "Ravi Menon",
        when: "2 h ago",
        text: "30 feels long when somebody stands in the rain with a phone. 20?",
      },
    ],
  },
  {
    id: "t3",
    quote: "UPI payments fail",
    messages: [{ id: "e", by: "Ravi Menon", when: "yesterday", text: "Cards too, or only UPI?" }],
    settled: { by: "Asha Kumar", when: "3 h ago" },
  },
];
export default function Example() {
  const [talks, setTalks] = useState(start);
  const [at, setAt] = useState<string | null>("t1");
  const change = (id: string, how: (talk: PageTalk) => PageTalk) =>
    setTalks((all) => all.map((t) => (t.id === id ? how(t) : t)));
  return (
    <div>
      <p className="cap">Beside a page, with one conversation open</p>
      <div
        className="overflow-hidden border border-border"
        style={{ width: 340, height: 560, borderRadius: "var(--radius-card)" }}
      >
        <PageComments
          talks={talks}
          at={at}
          onAt={setAt}
          onReply={(id, text) =>
            change(id, (t) => ({
              ...t,
              messages: [
                ...t.messages,
                { id: String(t.messages.length), by: "Asha Kumar", when: "now", text, own: true },
              ],
            }))
          }
          onSettle={(id, settled) =>
            change(id, (t) => ({ ...t, settled: settled ? { by: "Asha Kumar", when: "now" } : undefined }))
          }
          onEdit={(id, message, text) =>
            change(id, (t) => ({
              ...t,
              messages: t.messages.map((m) => (m.id === message ? { ...m, text } : m)),
            }))
          }
          onDelete={(id, message) =>
            change(id, (t) => ({ ...t, messages: t.messages.filter((m) => m.id !== message) }))
          }
          onClose={() => {}}
        />
      </div>
    </div>
  );
}
