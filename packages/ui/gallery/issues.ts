import type { Issue, IssueOptions } from "../src";
import { isoDay } from "../src/lib/days";
import { labels, projects, states } from "./data";

/** Made-up issues for the examples, and what their projects offer. */
export const issueOptions: IssueOptions = {
  states,
  people: [
    { id: "asha", name: "Asha Kumar", you: true },
    { id: "ravi", name: "Ravi Menon" },
    { id: "meera", name: "Meera Iyer" },
  ],
  labels: [...labels, { name: "Kitchen", color: "marigold" }],
  estimates: [
    [1, "1"],
    [2, "2"],
    [3, "3"],
    [5, "5"],
    [8, "8"],
  ],
  points: true,
  cycles: [
    { id: "6", name: "This cycle", note: `until ${Number(isoDay(9).slice(8))}` },
    { id: "7", name: "Next cycle" },
  ],
  milestones: [
    { id: "menu", name: "Faster menu" },
    { id: "pay", name: "Payments that heal themselves" },
  ],
  projects: projects.map(({ id, name, icon }) => ({ id, name, icon })),
  repeats: ["Every day", "Every week", "Every two weeks", "Every month"],
};
/** The kitchen's project gives sizes as on a shirt. */
export const shirtOptions: IssueOptions = {
  ...issueOptions,
  points: false,
  estimates: [
    [1, "S"],
    [2, "M"],
    [3, "L"],
    [4, "XL"],
  ],
};

const list = [
  {
    id: "38",
    key: "ORD-38",
    title: "Retry failed UPI payments",
    state: "review",
    priority: 1,
    labels: ["Payments"],
    estimate: 3,
    due: isoDay(0),
    assignee: "ravi",
    pull: { number: 214, state: "open" },
  },
  {
    id: "42",
    key: "ORD-42",
    title: "Cache the menu catalogue in Redis",
    state: "doing",
    priority: 2,
    labels: ["Backend"],
    estimate: 5,
    due: isoDay(1),
    assignee: "asha",
    cycle: "6",
    milestone: "menu",
    project: "ordering",
    pull: { number: 231, state: "draft" },
  },
  {
    id: "45",
    key: "ORD-45",
    title: "Write the runbook for a stuck orders queue",
    state: "todo",
    priority: 3,
    labels: ["Operations"],
    estimate: 2,
    due: isoDay(3),
    assignee: "asha",
    project: "ordering",
  },
  {
    id: "31",
    key: "KIT-31",
    title: "Print kitchen tickets in Tamil",
    state: "doing",
    priority: 2,
    labels: ["Kitchen"],
    estimate: 4,
    due: isoDay(5),
    assignee: "meera",
    project: "kitchen",
  },
  {
    id: "29",
    key: "KIT-29",
    title: "Show sold-out dishes in grey",
    state: "done",
    priority: 3,
    labels: ["Kitchen"],
    estimate: 1,
    assignee: "meera",
    project: "kitchen",
  },
  {
    id: "51",
    key: "ORD-51",
    title: "Order screen freezes on slow networks",
    state: "triage",
    priority: 0,
    labels: ["Bug"],
    project: "ordering",
  },
  {
    id: "27",
    key: "ORD-27",
    title: "Remember the last address",
    state: "done",
    priority: 3,
    labels: ["Feature"],
    estimate: 3,
    assignee: "asha",
    pull: { number: 188, state: "merged" },
  },
] as const satisfies Issue[];
export type SampleIssue = (typeof list)[number]["id"];
export const sampleIssues = Object.fromEntries(
  list.map((issue): [string, Issue] => [issue.id, issue]),
) as Record<SampleIssue, Issue>;
export const optionsFor = (issue: Issue) => (issue.key.startsWith("KIT") ? shirtOptions : issueOptions);
