import { useState } from "react";
import {
  CanvasBoard,
  type CanvasLine,
  type CanvasThing,
  PageEditor,
  type PageItem,
  type PageNode,
} from "../../src";
import { states } from "../data";

export const about = { group: "Pages and tables", order: 1, height: 1820, width: 900 } as const;

type Piece = string | PageNode;
const say = (piece: Piece): PageNode => (typeof piece === "string" ? { type: "text", text: piece } : piece);
const look = (type: string, text: string, attrs?: PageNode["attrs"]): PageNode => ({
  type: "text",
  text,
  marks: [attrs ? { type, attrs } : { type }],
});
const at = (id: string): PageNode => ({ type: "mention", attrs: { id } });
const p = (...pieces: Piece[]): PageNode => ({ type: "paragraph", content: pieces.map(say) });
const h = (level: number, text: string): PageNode => ({
  type: "heading",
  attrs: { level },
  content: [say(text)],
});
const box = (type: string, content: PageNode[], attrs?: PageNode["attrs"]): PageNode => ({
  type,
  attrs,
  content,
});
const list = (...lines: string[]) =>
  box(
    "bulletList",
    lines.map((line) => box("listItem", [p(line)])),
  );
const todo = (checked: boolean, ...pieces: Piece[]) => box("taskItem", [p(...pieces)], { checked });
const table = (...rows: string[][]) =>
  box(
    "table",
    rows.map((row, r) =>
      box(
        "tableRow",
        row.map((cell) => box(r ? "tableCell" : "tableHeader", [p(cell)])),
      ),
    ),
  );
const card = (id: string): PageNode => ({ type: "itemEmbed", attrs: { id } });
const doc = (...content: PageNode[]) => box("doc", content);

const page = doc(
  h(1, "Why the menu is cached"),
  p(
    "The menu is read ",
    look("bold", "forty times"),
    " for every order. Keeping it in Redis for 60 seconds takes most of that away. The names follow ",
    at("keys"),
    ", and checkout ",
    look("highlight", "always reads the price again", { color: "marigold" }),
    ".",
  ),
  box("callout", [p("Clear one kitchen with ", look("code", "redis-cli DEL menu:42"), ".")], {
    emoji: "🔑",
    tone: "green",
  }),
  h(2, "What is left"),
  box("taskList", [
    todo(true, "Read through the cache"),
    todo(false, "Clear it when a dish changes"),
    todo(false, "Ask ", at("retry"), " whether retries need it too"),
  ]),
  card("cache"),
  h(2, "How it was decided"),
  box("blockquote", [p("Prices must never be stale at checkout.")]),
  box("columns", [
    box("column", [h(3, "For"), list("Fewer reads on the busiest table", "Opens fast on a weak network")]),
    box("column", [
      h(3, "Against"),
      list("A changed dish can take a minute to show", "One more thing to clear"),
    ]),
  ]),
  table(
    ["Key", "Holds", "Lives for"],
    ["menu:{kitchen}", "The full menu", "60 s"],
    ["hours:{kitchen}", "Opening hours", "1 h"],
  ),
  box("details", [
    box("detailsSummary", [say("What we tried first")]),
    box("detailsContent", [
      p("A cache in each server. Two servers could show two menus, so it was taken out."),
    ]),
  ]),
  box(
    "codeBlock",
    [
      say(
        // biome-ignore lint/suspicious/noTemplateCurlyInString: it is code to look at
        "const menu = await cache.get(`menu:${kitchen}`, () => db.menu(kitchen), { ttl: 60 });",
      ),
    ],
    { language: "typescript" },
  ),
);

const drawn: CanvasThing[] = [
  { id: "clients", type: "frame", x: 0, y: 0, w: 190, h: 400, title: "Clients", fill: "paper" },
  { id: "services", type: "frame", x: 240, y: 0, w: 450, h: 400, title: "Services", fill: "green" },
  { id: "data", type: "frame", x: 810, y: 0, w: 400, h: 400, title: "Data and events", fill: "blue" },
  { id: "web", type: "shape", x: 30, y: 85, w: 125, h: 62, shape: "hexagon", text: "Web app", fill: "paper" },
  { id: "phone", type: "shape", x: 30, y: 250, w: 125, h: 62, shape: "rect", text: "iOS app", fill: "paper" },
  { id: "gate", type: "icon", x: 270, y: 140, icon: "i:globe:violet", label: "API gateway" },
  {
    id: "orders",
    type: "shape",
    x: 450,
    y: 85,
    w: 170,
    h: 66,
    shape: "round",
    text: "Orders service",
    fill: "marigold",
  },
  {
    id: "pay",
    type: "shape",
    x: 450,
    y: 266,
    w: 170,
    h: 66,
    shape: "round",
    text: "Payments",
    fill: "paper",
  },
  { id: "menu", type: "icon", x: 840, y: 30, icon: "i:database:pink", label: "Menu cache" },
  { id: "store", type: "icon", x: 840, y: 145, icon: "i:database:pink", label: "Orders" },
  { id: "queue", type: "icon", x: 840, y: 265, icon: "i:zap:pink", label: "Events" },
  { id: "tell", type: "icon", x: 1040, y: 265, icon: "i:bell:pink", label: "Messages" },
  {
    id: "note",
    type: "sticky",
    x: 1030,
    y: 35,
    w: 160,
    h: 110,
    text: "Cache the menu for 60 s. Prices must never be stale at checkout.",
    color: "yellow",
    by: "Asha Kumar",
  },
];
const lines: CanvasLine[] = (
  [
    ["web", "gate"],
    ["phone", "gate"],
    ["gate", "orders"],
    ["gate", "pay"],
    ["orders", "menu"],
    ["orders", "store"],
    ["orders", "queue"],
    ["queue", "tell"],
  ] as const
).map(([from, to]) => ({ id: `${from}-${to}`, from, to }));

const found: Record<string, PageItem> = {
  keys: { type: "page", title: "Cache key names", icon: "🔑" },
  retry: { type: "issue", title: "Retry failed UPI payments", key: "ORD-38", part: 0.8 },
  spare: { type: "issue", title: "Spare printer for the dosa station", key: "FES-59", part: 0.35 },
  cache: {
    type: "issue",
    title: "Cache the menu catalogue in Redis",
    key: "ORD-42",
    part: 0.35,
    priority: 2,
    due: "Tomorrow",
    assignee: "Asha Kumar",
  },
  arch: {
    type: "canvas",
    title: "Order architecture",
    icon: "🗺️",
    picture: <CanvasBoard things={drawn} lines={lines} picture label="Order architecture" />,
  },
  load: { type: "page", title: "Load test results", icon: "📈", trashed: true },
};
const status: Record<string, string> = { retry: "review", spare: "doing", cache: "doing" };

const Page = ({ of, still }: { of: PageNode; still?: boolean }) => {
  const [on, setOn] = useState(status);
  return (
    <PageEditor
      doc={of}
      editable={!still}
      team
      items={(id) => found[id] && { ...found[id], state: states.find((s) => s.id === on[id]) }}
      states={() => states}
      onState={(id, state) => setOn((was) => ({ ...was, [id]: state }))}
      picture={() => "later"}
    />
  );
};
export const css = `
.small { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; width: 760px; margin: 28px auto 0; padding-top: 20px; border-top: 1px solid var(--border); }
`;
const Example = () => (
  <>
    <div className="mx-auto" style={{ width: 760 }}>
      <Page of={page} />
    </div>
    <div className="small">
      <div>
        <p className="cap">Empty</p>
        <Page of={doc()} />
      </div>
      <div>
        <p className="cap">To read only</p>
        <Page
          still
          of={doc(
            p("Three tries, 400 ms apart. The dosa station gets the spare printer, see ", at("spare"), "."),
          )}
        />
      </div>
      <div>
        <p className="cap">The card of a canvas</p>
        <Page of={doc(card("arch"))} />
      </div>
      <div>
        <p className="cap">
          What isn't there: an item in the trash, one that is gone, and a picture on its way
        </p>
        <Page
          of={doc(card("load"), card("gone"), {
            type: "image",
            attrs: { src: "menu", alt: "The menu", width: 360, height: 150 },
          })}
        />
      </div>
    </div>
  </>
);
export default Example;
