import { useState } from "react";
import { CarryArea, ItemMark, ItemTabs, type OpenItem } from "../../src";
import { items, states } from "../data";

export const about = { group: "Navigation", order: 2, height: 460, width: 900 } as const;
export const css = `
.app { overflow: hidden; border: 1px solid var(--border); border-radius: 12px; }
.bar { display: flex; align-items: center; height: 44px; gap: 6px; padding: 0 8px; background: var(--sidebar); }
.sheet { height: 52px; background: var(--background); border-top: 1px solid var(--border); }
[data-style="night"] .bar { height: 52px; padding: 0 12px; background: var(--background); }
[data-style="night"] .sheet, [data-style="studio"] .sheet { height: 44px; }
[data-style="studio"] .app { background: var(--frame); }
[data-style="studio"] .sheet { margin: 0 8px 8px; border: 0; border-radius: var(--radius-overlay); }
`;

const first: OpenItem[] = [
  { id: "arch", name: items.arch.name, item: items.arch },
  { id: "caching", name: items.caching.name, item: items.caching },
  { id: "tif38", name: "Retry failed UPI payments", item: { type: "issue", state: states[4], part: 0.75 } },
  { id: "budget", name: "Launch budget", item: { type: "table", icon: "💰" } },
  { id: "webhook", name: items.webhook.name, item: items.webhook },
  { id: "runbook", name: items.runbook.name, item: items.runbook },
];

/** The strip as each style has it: on the sidebar's ground, above the page, or on the frame with the open tab growing out of the sheet. */
function Strip({ width }: { width: number }) {
  const [tabs, setTabs] = useState(first);
  const [here, setHere] = useState("caching");
  const close = (ids: string[]) => {
    const left = tabs.filter((tab) => !ids.includes(tab.id));
    setTabs(left);
    if (!ids.includes(here)) return;
    const at = tabs.findIndex((tab) => tab.id === here);
    setHere((tabs.slice(at).find((tab) => !ids.includes(tab.id)) ?? left.at(-1))?.id ?? "");
  };
  const put = (id: string, zone: "before" | "after", beside: string) =>
    setTabs((was) => {
      const tab = was.find((one) => one.id === id);
      const rest = was.filter((one) => one.id !== id);
      const at = rest.findIndex((one) => one.id === beside) + (zone === "after" ? 1 : 0);
      return tab ? [...rest.slice(0, at), tab, ...rest.slice(at)] : was;
    });
  return (
    <CarryArea
      hint="Drop beside a tab"
      show={(id) => {
        const tab = tabs.find((one) => one.id === id);
        return { name: tab?.name ?? "", mark: tab && <ItemMark item={tab.item} size={16} /> };
      }}
      may={(ids, key, zone) => {
        const id = key.replace("tab:", "");
        if (zone === "into" || ids.includes(id)) return null;
        return `Put ${zone} ${tabs.find((tab) => tab.id === id)?.name}`;
      }}
      onDrop={([id = ""], over) => over.zone !== "into" && put(id, over.zone, over.key.replace("tab:", ""))}
    >
      <div className="app" style={{ width }}>
        <div className="bar on-side">
          <ItemTabs
            tabs={tabs}
            current={here}
            onOpen={setHere}
            onClose={close}
            onAside={() => {}}
            onMove={put}
          />
        </div>
        <div className="sheet" />
      </div>
    </CarryArea>
  );
}
export default function Example() {
  return (
    <div className="col">
      {(
        [
          ["Six open items, with some room", 852],
          ["Less room: they shrink, the open one the least", 560],
          ["Very little: only the icons are left", 380],
        ] as const
      ).map(([says, width]) => (
        <div key={width}>
          <p className="cap">{says}</p>
          <Strip width={width} />
        </div>
      ))}
    </div>
  );
}
