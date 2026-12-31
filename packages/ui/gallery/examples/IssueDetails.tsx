import { type ReactNode, useState } from "react";
import { Glyph, type Issue, IssueDetails, type IssueDetailsProps, type IssueRef } from "../../src";
import { issueOptions, sampleIssues } from "../issues";

export const about = { group: "Issues", order: 3, height: 1160, width: 1300 } as const;
export const css = `
.two-issues { display: flex; gap: 28px; align-items: flex-start; }
.issue { height: 680px; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--background); }
.words { padding-bottom: 6rem; font-size: 14.5px; line-height: 1.65; }
.words > * { margin-block: 0.35em; }
.words > :first-child { margin-top: 0; }
.words > ul { padding-bottom: 2em; }
.words li { display: flex; gap: 0.6em; }
.words li span { margin-block: 0.35em; }
.words input { appearance: none; flex: none; display: grid; place-items: center; width: 16px; height: 16px; margin: 0.58em 0 0; border: 1.5px solid var(--input-hover); border-radius: var(--radius-mark); }
.words input:checked { background: var(--accent); border-color: var(--accent); }
.words input:checked::after { content: ""; width: 8px; height: 4px; margin-top: -2px; border: solid var(--accent-foreground); border-width: 0 0 2px 2px; rotate: -45deg; }
.words input:checked + span { color: var(--muted-foreground); text-decoration: line-through; text-decoration-color: var(--faint-foreground); }
.words button { display: inline; line-height: 1.375; font-weight: 500; text-decoration: underline; text-decoration-color: var(--border); text-underline-offset: 3px; }
`;

/** What the page editor will draw between the title and the steps. */
const Words = ({ children }: { children: ReactNode }) => <div className="words">{children}</div>;
const plan = ["Read through the cache", "Clear it when a dish changes", "Graph the hit rate"];

const first: IssueRef[] = [
  {
    id: "a",
    key: "ORD-61",
    title: "Read the menu through the cache",
    state: "done",
    assignee: "asha",
  },
  { id: "b", key: "ORD-62", title: "Clear it when a dish changes", state: "doing", assignee: "asha" },
  { id: "c", key: "ORD-63", title: "Graph the hit rate", state: "todo", assignee: "ravi" },
];
const cutOff: Issue = {
  id: "58",
  key: "ORD-58",
  title: "Pay button is cut off on small phones",
  state: "triage",
  priority: 0,
  labels: ["Bug"],
  project: "ordering",
};
const lost: Issue = {
  id: "60",
  key: "ORD-60",
  title: "Cannot find the pay button on my phone",
  state: "triage",
  priority: 0,
  project: "ordering",
};
const noLinks = { onLink: () => {}, onUnlink: () => {} };

/** Keeps what is changed, and answers with made-up steps. */
function Shown({
  start,
  startSteps = [],
  ...rest
}: { start: Issue; startSteps?: IssueRef[] } & Omit<
  IssueDetailsProps,
  "issue" | "options" | "onChange" | "onTitle" | "onOpen"
>) {
  const [issue, setIssue] = useState(start);
  const [steps, setSteps] = useState(startSteps);
  const [ideas, setIdeas] = useState<"rest" | "busy" | "here">("rest");
  const add = (titles: string[]) =>
    setSteps([
      ...steps,
      ...titles.map((title, i) => ({
        id: `${steps.length + i}`,
        key: "ORD-70",
        title,
        state: "todo",
      })),
    ]);
  return (
    <IssueDetails
      {...rest}
      issue={issue}
      options={issueOptions}
      steps={steps}
      onChange={(change) => setIssue({ ...issue, ...change })}
      onTitle={(title) => setIssue({ ...issue, title })}
      onOpen={() => {}}
      onAddStep={(title) => add([title])}
      onStep={(id, { state = "todo" }) =>
        setSteps(steps.map((step) => (step.id === id ? { ...step, state } : step)))
      }
      ideas={{
        state: ideas,
        ideas: ["Measure how long the menu takes now", "Turn it on for one shop first"],
        sample: true,
        onAsk: () => {
          setIdeas("busy");
          setTimeout(() => setIdeas("here"), 650);
        },
        onAdd: (titles) => {
          add(titles);
          setIdeas("rest");
        },
        onClose: () => setIdeas("rest"),
      }}
    />
  );
}

export default () => (
  <div className="two-issues">
    <div>
      <p className="cap">With room: the properties stay beside the words</p>
      <div className="issue" style={{ width: 784 }}>
        <Shown
          start={sampleIssues["42"]}
          startSteps={first}
          blocks={[
            {
              id: "53",
              key: "ORD-53",
              title: "Ring an alarm when the queue passes 200",
              state: "todo",
            },
          ]}
          outside={{
            ...noLinks,
            code: {
              service: "github",
              pull: {
                repo: "tiffin/orders",
                number: 231,
                state: "draft",
                checks: [{ name: "Tests", ok: true }, { name: "Types", ok: true }, { name: "Preview" }],
              },
            },
          }}
        >
          <Words>
            <p>
              Follow{" "}
              <button type="button">
                <span className="mr-1 inline-block align-[-0.14em]">
                  <Glyph icon="⚡" size={15} />
                </span>
                Caching decision
              </button>
              . Checkout must skip the cache.
            </p>
            <ul>
              {plan.map((text, i) => (
                <li key={text}>
                  <input type="checkbox" aria-label={text} defaultChecked={!i} />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </Words>
        </Shown>
      </div>
      <p className="cap" style={{ marginTop: 20 }}>
        It waits in triage, for somebody who can only read it
      </p>
      <div className="issue" style={{ width: 784, height: 360 }}>
        <Shown start={lost} can="read" waits>
          <Words>
            <p>From a customer message.</p>
          </Words>
        </Shown>
      </div>
    </div>
    <div>
      <p className="cap">Beside other work, or on a phone</p>
      <div className="issue" style={{ width: 440 }}>
        <Shown
          narrow
          start={cutOff}
          outside={{
            ...noLinks,
            code: { service: "github", branch: "asha/ord-58-pay-button-is-cut-off-on-small-phones" },
            message: {
              service: "slack",
              where: "#customers",
              who: "Divya",
              when: "5 h ago",
              text: "The pay button is half off the screen on my old phone. I had to turn it sideways to pay.",
              note: "2 replies. The thread hears about it when this is finished.",
            },
          }}
        >
          <Words>
            <p>Seen on a 5 inch screen.</p>
          </Words>
        </Shown>
      </div>
    </div>
  </div>
);
