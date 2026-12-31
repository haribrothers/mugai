import { useState } from "react";
import { type PadBlock, Scratchpad, type ScratchpadProps, toast } from "../../src";
import { inked, padActs } from "../pads";

export const about = { group: "Scratchpad", order: 1, height: 1210, width: 1100 } as const;
export const css = `
.frame { width: 1052px; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--background); }
/* As if the pointer were over the second block: its grip, tools, copy and menu show. */
.frame section[aria-label^="Is it there?"] .opacity-0 { opacity: 1; }
`;

const printer: readonly PadBlock[] = [
  {
    id: "words",
    language: "text",
    text: "The TM-88 by the dosa station drops off the network when it is humid.\nThe address is fixed now, and a ticket gets three tries.",
  },
  {
    id: "there",
    language: "shell",
    name: "Is it there?",
    ...inked([
      "ping {name:-c} {number:3} printer-2.local",
      "curl {name:-s} http://printer-2.local/status | jq {string:'.queue'}",
    ]),
  },
  {
    id: "works",
    language: "json",
    name: "Settings that work",
    ...inked([
      "{",
      '  {name:"printer"}: {string:"kitchen-2"},',
      '  {name:"width_mm"}: {number:80},',
      '  {name:"copies"}: {number:1},',
      '  {name:"cut"}: {number:true},',
      '  {name:"retry"}: { {name:"times"}: {number:3}, {name:"wait_ms"}: {number:400} }',
      "}",
    ]),
  },
  {
    id: "before",
    language: "json",
    name: "Settings before",
    folded: true,
    ...inked([
      "{",
      '  {name:"printer"}: {string:"kitchen-2"},',
      '  {name:"width_mm"}: {number:80},',
      '  {name:"retry"}: { {name:"times"}: {number:0} }',
      "}",
    ]),
  },
  {
    id: "lost",
    language: "sql",
    name: "Tickets that never printed",
    ...inked([
      "{keyword:SELECT} kitchen, {keyword:count}(*) {keyword:AS} lost",
      "{keyword:FROM} tickets",
      "{keyword:WHERE} printed_at {keyword:IS} {number:NULL}",
      "{keyword:GROUP} {keyword:BY} kitchen;",
    ]),
  },
  {
    id: "todo",
    language: "checklist",
    text: "[x] Give the printer a fixed address\n[x] Three tries, 400 ms apart\n[ ] Put spare paper under the counter\n",
  },
];
const launch: readonly PadBlock[] = [
  {
    id: "launch",
    language: "text",
    text: "We are open for the festival. Order before 6 and we'll bring it hot.\n\nMaybe shorter?\n\nFestival food, hot at your door. Order before 6.\n",
  },
];

let made = 0;
function Pad({
  start,
  title: first,
  icon,
  counts,
}: Pick<ScratchpadProps, "title" | "icon" | "counts"> & { start: readonly PadBlock[] }) {
  const [blocks, setBlocks] = useState(start);
  const [title, setTitle] = useState(first);
  const change = (id: string, more: Partial<PadBlock>) =>
    setBlocks((all) => all.map((b) => (b.id === id ? { ...b, ...more } : b)));
  return (
    <Scratchpad
      {...padActs}
      title={title}
      onTitle={setTitle}
      icon={icon}
      blocks={blocks}
      counts={counts}
      // The colours belong to the words they were made for. In the app the code editor makes new ones.
      onText={(id, text) => change(id, { text, marks: undefined })}
      onLanguage={(id, language) => change(id, { language, marks: undefined })}
      onName={(id, name) => change(id, { name })}
      onFold={(ids, folded) =>
        setBlocks((all) => all.map((b) => (ids.includes(b.id) ? { ...b, folded } : b)))
      }
      onRunning={(id, running) => change(id, { running })}
      onAdd={(kind, at) => {
        made += 1;
        const block = { id: `new${made}`, language: kind === "code" ? "plain" : kind, text: "" };
        setBlocks((all) => [...all.slice(0, at), block, ...all.slice(at)]);
      }}
      onMove={(id, to) =>
        setBlocks((all) => {
          const rest = all.filter((b) => b.id !== id);
          const own = all.filter((b) => b.id === id);
          return [...rest.slice(0, to), ...own, ...rest.slice(to)];
        })
      }
      onDelete={(id) => {
        setBlocks((all) => all.filter((b) => b.id !== id));
        toast({ title: "Block deleted", action: { label: "Undo", onClick: () => setBlocks(blocks) } });
      }}
      onResult={() => toast({ title: "Copied" })}
    />
  );
}
export default () => (
  <div className="col">
    <div>
      <p className="cap">
        Several blocks. The pointer is over the second one, so it also shows its grip, its tools and its menu
      </p>
      <div className="frame" style={{ height: 890 }}>
        <Pad
          start={printer}
          title="Printer notes"
          icon="🖨️"
          counts={{ lines: 28, words: 98, size: "597 B" }}
        />
      </div>
    </div>
    <div>
      <p className="cap">One block: its tools move to the bar at the top</p>
      <div className="frame" style={{ height: 200 }}>
        <Pad start={launch} title="Rough: launch message" counts={{ lines: 5, words: 25, size: "134 B" }} />
      </div>
    </div>
  </div>
);
