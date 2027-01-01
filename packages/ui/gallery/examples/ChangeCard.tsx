import { type ComponentProps, useState } from "react";
import { type AiChange, type AiStatus, ChangeCard } from "../../src";
import { states } from "../data";

export const about = { group: "Ask AI", order: 2, height: 810, width: 1100 } as const;

export const css = `
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 24px 40px; align-items: start; }
.two > div { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; }
`;
const status = (id: string, part?: number): AiStatus => ({ state: states.find((s) => s.id === id)!, part });
const starts = status("triage").state;
type State = ComponentProps<typeof ChangeCard>["state"];
interface Want {
  says: string;
  state: State;
  change: AiChange;
  trusts?: boolean;
}
const wants: Want[][] = [
  [
    {
      says: "It asks first. Each line can be left out",
      state: "ask",
      trusts: true,
      change: {
        kind: "issue",
        place: "Ordering app",
        starts,
        list: [
          {
            id: "keyboard",
            title: "Keyboard covers the total on small phones",
            priority: 2,
            label: "Bug",
            note: "Seen on a 5 inch Android phone.",
            keep: true,
          },
          {
            id: "total",
            title: "Show the total above the pay button",
            priority: 3,
            label: "Feature",
            keep: true,
          },
          { id: "tablet", title: "Try the order screen on a tablet", priority: 0, keep: false },
        ],
      },
    },
    {
      says: "A page is shown before it is made",
      state: "ask",
      trusts: true,
      change: {
        kind: "page",
        place: "Festival launch",
        title: "What to tell the cooks",
        text: "Prices are fixed for all three days, so **nobody changes a dish** after Monday.\n\n- The dosa station gets a spare printer\n- The load test runs on Thursday evening",
      },
    },
  ],
  [
    {
      says: "A move says from what, to what",
      state: "ask",
      trusts: true,
      change: {
        kind: "status",
        name: "Cache the menu catalogue in Redis",
        from: status("doing", 0.35),
        to: status("review", 0.75),
      },
    },
    {
      says: "What leaves the workspace always asks, and can be edited",
      state: "ask",
      change: {
        kind: "send",
        service: "slack",
        to: "#festival",
        text: "The load test is on Thursday after nine, so it stays out of the kitchen's way.",
      },
    },
    {
      says: "Done, with a way back",
      state: "done",
      change: {
        kind: "comment",
        name: "Pay button is cut off on small phones",
        text: "A second customer reports this, on a 5 inch Android phone.",
      },
    },
    {
      says: "Refused: nothing happened",
      state: "no",
      change: {
        kind: "status",
        name: "Write the runbook for a stuck orders queue",
        from: status("todo"),
        to: status("done", 1),
      },
    },
  ],
];
function One({ says, trusts, ...first }: Want) {
  const [change, setChange] = useState(first.change);
  const [state, setState] = useState(first.state);
  const done = () => setState("done");
  return (
    <div>
      <p className="cap">{says}</p>
      <ChangeCard
        change={change}
        state={state}
        onChange={setChange}
        onDo={done}
        onRefuse={() => setState("no")}
        trust={trusts ? { onAllow: done } : undefined}
        onOpen={change.kind === "send" ? undefined : () => {}}
        opens={{ type: "issue", state: starts }}
        onUndo={() => setState("ask")}
        note={change.kind === "send" ? "Sample: nothing left Mugai" : undefined}
      />
    </div>
  );
}
export default function Example() {
  return (
    <div className="two">
      {wants.map((list) => (
        <div key={list[0]?.says}>
          {list.map((want) => (
            <One key={want.says} {...want} />
          ))}
        </div>
      ))}
    </div>
  );
}
