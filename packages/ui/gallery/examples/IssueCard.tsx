import { useState } from "react";
import { IssueCard, type IssueShow, StateMark } from "../../src";
import { states } from "../data";
import { optionsFor, type SampleIssue, sampleIssues } from "../issues";

export const about = { group: "Issues", order: 2, height: 470, width: 960 } as const;
export const css = `
.board { display: flex; gap: 12px; align-items: flex-start; }
.lane { width: 280px; flex: none; padding: 0 8px 8px; border-radius: var(--radius-card); background: var(--background-sunken); }
.lane h2 { display: flex; align-items: center; gap: 8px; height: 40px; margin: 0; padding: 0 4px; font: inherit; font-weight: 500; }
.lane h2 span { color: var(--muted-foreground); font-weight: 400; }
.cards { display: grid; gap: 8px; }
.three { display: grid; grid-template-columns: 264px 264px 264px; gap: 20px; margin-top: 20px; }
`;
const usual = new Set<IssueShow>(["key", "labels", "due", "assignee", "estimate", "pull"]);
const few = new Set<IssueShow>(["key"]);
const all = new Set<IssueShow>([...usual, "project"]);
const lanes: [string, SampleIssue[]][] = [
  ["doing", ["42"]],
  ["review", ["38"]],
  ["done", ["27", "29"]],
];
function Card({ id, show = usual }: { id: SampleIssue; show?: ReadonlySet<IssueShow> }) {
  const [issue, setIssue] = useState(sampleIssues[id]);
  return (
    <IssueCard
      issue={issue}
      options={optionsFor(issue)}
      show={show}
      onOpen={() => {}}
      onChange={(change) => setIssue({ ...issue, ...change })}
    />
  );
}
export default () => (
  <div>
    <div className="board">
      {lanes.map(([id, ids]) => {
        const state = states.find((s) => s.id === id);
        if (!state) return null;
        return (
          <section key={id} className="lane">
            <h2>
              <StateMark state={state} part={state.group === "completed" ? 1 : 0.5} size={15} />
              {state.name}
              <span>{ids.length}</span>
            </h2>
            <div className="cards">
              {ids.map((issue) => (
                <Card key={issue} id={issue} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
    <div className="three">
      <div>
        <p className="cap">Only the number is shown</p>
        <Card id="45" show={few} />
      </div>
      <div>
        <p className="cap">Everything a card can show</p>
        <Card id="45" show={all} />
      </div>
      <div>
        <p className="cap">New, with nobody on it</p>
        <Card id="51" />
      </div>
    </div>
  </div>
);
