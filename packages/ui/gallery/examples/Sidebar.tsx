import { useState } from "react";
import { Button, type Carried, CarryArea, FolderMark, ItemMark } from "../../src";
import { findRow, moveRows, renameRow, SampleSidebar, sampleTree } from "../tree";

export const about = { group: "Navigation", order: 1, height: 760 } as const;
export const css = `
.frame { width: 256px; min-height: 712px; padding: 12px; border-radius: 12px; border: 1px solid var(--border); }
.look { display: grid; gap: 20px; justify-items: start; align-content: start; width: 300px; font-size: 14px; }
.look p { margin: 0 0 8px; }
`;

const two = ["retries", "webhook"];
export default function Example() {
  const [tree, setTree] = useState(sampleTree);
  const [picked, setPicked] = useState<string[]>(two);
  const [renaming, setRenaming] = useState<string>();
  const [carried, setCarried] = useState<Carried>();
  const [landed, setLanded] = useState<readonly string[]>([]);
  const rest = () => {
    setPicked([]);
    setRenaming(undefined);
    setCarried(undefined);
  };
  const carry = () => {
    const to = document.querySelector('[data-drop="folder:f-ops"]')?.getBoundingClientRect();
    if (!to) return;
    rest();
    setPicked(two);
    const over = { key: "folder:f-ops", zone: "into", says: "Move to Operations" } as const;
    setCarried({ ids: two, x: to.left + 120, y: to.top + 12, over });
  };
  const steps = [
    [
      "Caching decision is open. Two rows are picked: hold Command and click, or hold Shift for everything in between.",
      "Pick two rows",
      () => {
        rest();
        setPicked(two);
      },
    ],
    [
      "A name is typed over where it stands.",
      "Rename Architecture",
      () => {
        rest();
        setRenaming("f-arch");
      },
    ],
    ["What is carried fades, and the place that takes it gets a ring.", "Carry them to Operations", carry],
    ["Everything back to how it was.", "Let go", rest],
  ] as const;
  return (
    <CarryArea
      carried={carried}
      hint="Drop on a project or a folder"
      along={(id) => (picked.includes(id) ? picked : [id])}
      show={(id) => {
        const row = findRow(tree, id);
        if (row?.kind === "folder") return { name: row.name, mark: <FolderMark color={row.color} /> };
        return {
          name: row?.name ?? "",
          mark: row?.kind === "item" ? <ItemMark item={row.item} size={16} /> : null,
        };
      }}
      may={(ids, key, zone) => {
        const [kind, id = ""] = key.split(":");
        const inside = (row?: ReturnType<typeof findRow>): boolean =>
          Boolean(row?.rows?.some((r) => r.id === id || inside(r)));
        if (ids.includes(id) || ids.some((other) => inside(findRow(tree, other)))) return false;
        if (kind === "loose") return "Take out of its project";
        const name = findRow(tree, id)?.name;
        if (zone === "into") return kind === "item" ? null : `Move to ${name}`;
        return kind === "project" ? null : `Put ${zone} ${name}`;
      }}
      onDrop={(ids, over) => {
        setTree((was) => moveRows(was, ids, over.key.replace(/^\w+:/, ""), over.zone));
        setPicked([]);
        setLanded(ids);
      }}
    >
      <div className="row" style={{ alignItems: "flex-start", gap: 40 }}>
        <div className="frame on-side">
          <SampleSidebar
            projects={tree.projects}
            loose={tree.loose}
            picked={picked}
            onPick={setPicked}
            renaming={renaming}
            onRenaming={setRenaming}
            onRename={(id, name) => setTree((was) => renameRow(was, id, name))}
            landed={landed}
          />
        </div>
        <div className="look">
          {steps.map(([says, name, run]) => (
            <div key={name}>
              <p>{says}</p>
              <Button size="sm" variant="outline" onClick={run}>
                {name}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </CarryArea>
  );
}
