import type { IssueState, MarkedItem } from "../src";

/** Made-up things for the examples: a small food company, its projects and what is in them. */
export interface SampleProject {
  id: string;
  name: string;
  icon: string;
  summary: string;
}
export const projects: SampleProject[] = [
  {
    id: "ordering",
    name: "Ordering app",
    icon: "🛵",
    summary: "Order from a phone in under a minute, on any network.",
  },
  {
    id: "kitchen",
    name: "Kitchen display",
    icon: "🍲",
    summary: "Tickets the kitchen can read across the room, in Tamil and English.",
  },
  {
    id: "festival",
    name: "Festival launch",
    icon: "🪔",
    summary: "Six times the usual orders for three days. Nothing falls over.",
  },
];

export const folders = [
  { id: "arch", name: "Architecture", color: "blue" },
  { id: "ops", name: "Operations", color: "marigold" },
  { id: "keys", name: "Credentials", color: "grey" },
  { id: "print", name: "Printing", color: "pink" },
];

export const states: IssueState[] = [
  { id: "triage", name: "Triage", group: "triage", color: "pink" },
  { id: "backlog", name: "Backlog", group: "backlog", color: "grey" },
  { id: "todo", name: "To do", group: "unstarted", color: "grey" },
  { id: "doing", name: "In progress", group: "started", color: "marigold" },
  { id: "review", name: "In review", group: "started", color: "blue" },
  { id: "done", name: "Done", group: "completed", color: "green" },
  { id: "cancelled", name: "Cancelled", group: "cancelled", color: "grey" },
];

export const labels = [
  { name: "Bug", color: "red" },
  { name: "Feature", color: "green" },
  { name: "Backend", color: "blue" },
  { name: "Payments", color: "violet" },
  { name: "Operations", color: "teal" },
  { name: "Security", color: "grey" },
];

export interface SampleItem extends MarkedItem {
  id: string;
  name: string;
  end?: string;
}
const doing = states[3];
const all = {
  arch: { type: "canvas", name: "Order architecture", icon: "🗺️" },
  caching: { type: "page", name: "Caching decision", icon: "⚡" },
  retries: { type: "page", name: "Payment retries", icon: "💳" },
  costs: { type: "pad", name: "Kitchen costs, December" },
  webhook: { type: "pad", name: "UPI webhook payload" },
  runbook: { type: "runbook", name: "Drain the orders queue", icon: "🚰" },
  redis: { type: "secret", name: "Redis URL", secret: "key" },
  doors: {
    type: "secret",
    name: "Kitchen shutter, safe and alarm",
    secret: "code",
    icon: "i:door-closed:marigold",
  },
  voice: { type: "voice", name: "Kitchen visit, printers" },
  cache: {
    type: "issue",
    name: "Cache the menu catalogue in Redis",
    state: doing,
    part: 0.35,
    end: "ORD-42",
  },
} as const satisfies Record<string, Omit<SampleItem, "id">>;
export type SampleId = keyof typeof all;
export const items = Object.fromEntries(
  Object.entries(all).map(([id, item]) => [id, { id, ...item }]),
) as Record<SampleId, SampleItem>;
export const list = (...ids: SampleId[]): SampleItem[] => ids.map((id) => items[id]);
