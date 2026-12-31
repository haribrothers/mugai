import {
  FileText,
  Heading1,
  Heading2,
  Heading3,
  type LucideIcon,
  NotebookPen,
  Sparkles,
  Table,
  Table2,
  TableOfContents,
  Type,
  Waypoints,
} from "lucide-react";
import { useState } from "react";
import { type BlockChoice, BlockMenu, findBlocks, ItemMark, type MarkedItem } from "../../src";
import { states } from "../data";

export const about = { group: "Pages and tables", order: 2, height: 460, width: 1120, floats: true } as const;

const icon = (Icon: LucideIcon) => <Icon size={17} strokeWidth={1.8} aria-hidden="true" />;
const blocks: BlockChoice[] = [
  { id: "ai", group: "AI", label: "Write with AI", hint: "Say what you need", mark: icon(Sparkles) },
  { id: "sum", group: "AI", label: "Summarise this page", mark: icon(FileText) },
  { id: "meeting", group: "AI", label: "Meeting notes", hint: "Listen or paste", mark: icon(NotebookPen) },
  { id: "draw", group: "AI", label: "Draw this page as a diagram", mark: icon(Waypoints) },
  { id: "text", group: "Turn into", label: "Text", mark: icon(Type), words: "paragraph plain" },
  { id: "h1", group: "Turn into", label: "Heading 1", mark: icon(Heading1), keys: "#", words: "title big" },
  { id: "h2", group: "Turn into", label: "Heading 2", mark: icon(Heading2), keys: "##", words: "subtitle" },
  { id: "h3", group: "Turn into", label: "Heading 3", mark: icon(Heading3), keys: "###" },
  {
    id: "new",
    group: "Connect",
    label: "New table with views",
    mark: icon(Table2),
    words: "database board gallery",
  },
  {
    id: "old",
    group: "Connect",
    label: "Existing table",
    hint: "Pick one",
    mark: icon(Table2),
    words: "database board gallery",
  },
  { id: "toc", group: "Insert", label: "Table of contents", mark: icon(TableOfContents), words: "outline" },
  { id: "table", group: "Insert", label: "Simple table", mark: icon(Table), words: "grid rows columns" },
];
const state = (id: string) => states.find((s) => s.id === id);
const link = (id: string, label: string, hint: string, item: MarkedItem): BlockChoice => ({
  id,
  group: "Link to",
  label,
  hint,
  mark: <ItemMark item={item} size={17} />,
});
const items = [
  link("cache", "Cache the menu catalogue in Redis", "Issue", {
    type: "issue",
    state: state("doing"),
    part: 0.35,
  }),
  link("menu", "Festival menu", "Table", { type: "table", icon: "🍛" }),
  link("freeze", "Freeze menu prices for three days", "Issue", { type: "issue", state: state("todo") }),
  link("caching", "Caching decision", "Page", { type: "page", icon: "⚡" }),
  link("keys", "Cache key names", "Page", { type: "page", icon: "🔑" }),
  link("arch", "Order architecture", "Canvas", { type: "canvas", icon: "🗺️" }),
  link("check", "Festival check-in", "Page", { type: "page", icon: "🗓️" }),
  link("mortem", "Festival day pre-mortem", "Canvas", { type: "canvas", icon: "🪔" }),
];
function Menu({ title, typed, choices }: { title: string; typed: string; choices: BlockChoice[] }) {
  const [field, setField] = useState<HTMLInputElement | null>(null);
  const [text, setText] = useState(typed);
  const found = choices === items ? items : findBlocks(choices, text.slice(1));
  return (
    <div>
      <p className="cap">{title}</p>
      <input
        ref={setField}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label={title}
        className="block w-full rounded-badge bg-transparent text-read text-accent-text"
        style={{ height: 24, marginBottom: 2 }}
      />
      <BlockMenu items={found} field={field} command={(choice) => setText(choice.label)} />
    </div>
  );
}
const Example = () => (
  <div className="grid gap-12" style={{ gridTemplateColumns: "repeat(3, 320px)" }}>
    <Menu title="A slash: everything that can go here" typed="/" choices={blocks} />
    <Menu title="Letters after it keep what matches" typed="/tab" choices={blocks} />
    <Menu title="An at sign: something to link to" typed="@menu" choices={items} />
  </div>
);
export default Example;
