import { FilePlus2, FolderPlus, Pencil, SquareArrowOutUpRight, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  DropdownMenuItem,
  type DropZone,
  type ItemTreeRow,
  type ProjectRow,
  Sidebar,
  type SidebarProps,
  type TreeRow,
} from "../src";

type Item = ItemTreeRow["item"];
const row = (id: string, name: string, item: Item, rows?: TreeRow[]): ItemTreeRow => ({
  kind: "item",
  id,
  name,
  href: `#item-${id}`,
  item,
  rows,
});
const folder = (id: string, name: string, color: string, rows: TreeRow[]): TreeRow => ({
  kind: "folder",
  id,
  name,
  href: `#folder-${id}`,
  color,
  rows,
});
const project = (id: string, name: string, icon: string, rows: TreeRow[]): ProjectRow => ({
  kind: "project",
  id,
  name,
  href: `#project-${id}`,
  icon,
  rows,
});

/** Everything the made-up workspace has. */
export interface SampleTree {
  projects: ProjectRow[];
  loose: ItemTreeRow[];
}
export const sampleTree: SampleTree = {
  projects: [
    project("ordering", "Ordering app", "🛵", [
      folder("f-arch", "Architecture", "blue", [
        folder("f-dec", "Decisions", "green", [
          row("retries", "Payment retries", { type: "page", icon: "💳" }),
          row("caching", "Caching decision", { type: "page", icon: "⚡" }, [
            row("cache-keys", "Cache key names", { type: "page", icon: "🔑" }),
          ]),
        ]),
        row("arch", "Order architecture", { type: "canvas", icon: "🗺️" }),
      ]),
      folder("f-ops", "Operations", "marigold", [
        row("runbook", "Drain the orders queue", { type: "runbook", icon: "🚰" }),
      ]),
      row("codehost", "Code host", { type: "secret", secret: "login" }),
      row("oncall", "Who to call", { type: "page", icon: "📟" }),
      row("webhook", "UPI webhook payload", { type: "pad" }),
    ]),
    project("kitchen", "Kitchen display", "🍲", [row("costs", "Kitchen costs, December", { type: "pad" })]),
    project("festival", "Festival launch", "🪔", [
      row("budget", "Launch budget", { type: "table", icon: "💰" }),
    ]),
  ],
  loose: [
    row("bcard", "Business debit card", { type: "secret", secret: "card" }),
    row("bank", "Tiffin current account", { type: "secret", secret: "bank" }),
  ],
};
export const favourites: ItemTreeRow[] = [
  row("budget", "Launch budget", { type: "table", icon: "💰" }),
  row("arch", "Order architecture", { type: "canvas", icon: "🗺️" }),
];
/** The branches that are open at first. */
export const openAtFirst = ["ordering", "f-arch", "f-dec", "caching"];

const each = <T extends TreeRow | ProjectRow>(rows: T[], change: (rows: TreeRow[]) => TreeRow[]): T[] =>
  rows.map((r) => (r.rows ? { ...r, rows: change(each([...r.rows], change)) } : r));
/** The same tree with one change in every list of it. */
const mapTree = (tree: SampleTree, change: (rows: TreeRow[]) => TreeRow[]): SampleTree => ({
  projects: each(tree.projects, change),
  loose: change(each(tree.loose, change)).filter((r) => r.kind === "item"),
});

export function findRow(tree: SampleTree, id: string): TreeRow | ProjectRow | undefined {
  const all: (TreeRow | ProjectRow)[] = [...tree.projects, ...tree.loose];
  for (let r = all.pop(); r; r = all.pop()) {
    if (r.id === id) return r;
    all.push(...(r.rows ?? []));
  }
  return undefined;
}
export function renameRow(tree: SampleTree, id: string, name: string): SampleTree {
  const named = mapTree(tree, (rows) => rows.map((r) => (r.id === id ? { ...r, name } : r)));
  return { ...named, projects: named.projects.map((p) => (p.id === id ? { ...p, name } : p)) };
}
/** Puts rows inside another one or beside it. */
export function moveRows(tree: SampleTree, ids: readonly string[], to: string, zone: DropZone): SampleTree {
  const rows = ids.map((id) => findRow(tree, id)).filter((r) => r !== undefined && r.kind !== "project");
  const rest = mapTree(tree, (list) => list.filter((r) => !ids.includes(r.id)));
  if (to === "all") return { ...rest, loose: [...rest.loose, ...rows.filter((r) => r.kind === "item")] };
  const put = <T extends TreeRow | ProjectRow>(list: T[]): T[] =>
    list.map((r) => (r.id === to && zone === "into" ? { ...r, rows: [...(r.rows ?? []), ...rows] } : r));
  const beside = (list: TreeRow[]) =>
    put(list).flatMap((r) => {
      if (r.id !== to || zone === "into") return [r];
      return zone === "before" ? [...rows, r] : [r, ...rows];
    });
  const moved = mapTree(rest, beside);
  return { ...moved, projects: put(moved.projects) };
}

const Line = DropdownMenuItem;
/** The sample tree in a sidebar that opens, picks and renames by itself. */
export function SampleSidebar(props: Partial<SidebarProps>) {
  const [open, setOpen] = useState(() => new Set(openAtFirst));
  const [here, setHere] = useState("caching");
  return (
    <Sidebar
      projects={sampleTree.projects}
      loose={sampleTree.loose}
      favourites={favourites}
      open={open}
      onOpenChange={(id, on) =>
        setOpen((was) => new Set(on ? [...was, id] : [...was].filter((other) => other !== id)))
      }
      current={here}
      onGo={(r) => setHere(r.id)}
      menu={(ids) =>
        ids.length ? (
          <>
            <Line icon={<SquareArrowOutUpRight size={15} />}>Open</Line>
            {ids.length === 1 && (
              <Line icon={<Pencil size={15} />} shortcut="F2" onClick={() => props.onRenaming?.(ids[0])}>
                Rename
              </Line>
            )}
            <Line icon={<Trash2 size={15} />} variant="destructive">
              {ids.length > 1 ? `Move ${ids.length} things to trash` : "Move to trash"}
            </Line>
          </>
        ) : (
          <>
            <Line icon={<FolderPlus size={15} />}>New project</Line>
            <Line icon={<FilePlus2 size={15} />}>New page</Line>
          </>
        )
      }
      add={() => (
        <>
          <Line icon={<FilePlus2 size={15} />}>Page</Line>
          <Line icon={<FolderPlus size={15} />}>Folder</Line>
        </>
      )}
      onAddPage={() => {}}
      onAddProject={() => {}}
      onAddLoose={() => {}}
      {...props}
    />
  );
}
