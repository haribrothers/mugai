import {
  ArrowUpRight,
  Copy,
  FilePlus2,
  FolderInput,
  FolderPlus,
  LayoutTemplate,
  Link2,
  type LucideIcon,
  Palette,
  PanelRight,
  Pencil,
  Plug,
  Plus,
  Settings2,
  SmilePlus,
  SquareCheckBig,
  SquareTerminal,
  StarOff,
  Trash2,
  UserPlus,
} from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import {
  ContextMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  FolderMark,
  Glyph,
  ItemMark,
  ServiceLogo,
} from "../../src";
import { folders, list, projects } from "../data";

export const about = { group: "Actions", order: 5, height: 530, width: 640, floats: true } as const;

export const css = `
.panel { width: 340px; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface); overflow: hidden; }
.line { display: flex; align-items: center; gap: var(--space-2); height: 40px; padding-inline: var(--space-3); border-bottom: 1px solid var(--border); }
.line:hover, .line.on { background: var(--hover); }
.line > span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.free { display: grid; place-items: center; height: 120px; color: var(--muted-foreground); }
`;
const entry = (Icon: LucideIcon, name: string, variant?: "destructive") => (
  <DropdownMenuItem key={name} icon={<Icon size={15} />} variant={variant}>
    {name}
  </DropdownMenuItem>
);
const inside = (Icon: LucideIcon, name: string, items: ReactNode) => (
  <DropdownMenuSub label={name} icon={<Icon size={15} />}>
    {items}
  </DropdownMenuSub>
);
const places = projects.map(({ id, name, icon }) => (
  <DropdownMenuItem key={id} icon={<Glyph icon={icon} size={15} />}>
    {name}
  </DropdownMenuItem>
));
const ground = (
  <>
    {entry(FilePlus2, "New page")}
    {entry(FolderPlus, "New folder")}
  </>
);
const ofProject = (
  <>
    {inside(Plus, "New inside", ground)}
    <DropdownMenuSeparator />
    {entry(Pencil, "Rename")}
    {entry(SmilePlus, "Change icon")}
    <DropdownMenuSeparator />
    {entry(SquareCheckBig, "Issues")}
    {entry(SquareTerminal, "Open a terminal")}
    {entry(UserPlus, "Share…")}
    {entry(Settings2, "Project settings")}
    <DropdownMenuSeparator />
    {entry(Trash2, "Delete project", "destructive")}
  </>
);
const ofFolder = (
  <>
    {inside(Plus, "New inside", ground)}
    <DropdownMenuSeparator />
    {entry(Pencil, "Rename")}
    {entry(SmilePlus, "Change icon")}
    {entry(Palette, "Colour")}
    {inside(FolderInput, "Move to", places)}
    {entry(SquareTerminal, "Open in the terminal")}
    <DropdownMenuSeparator />
    {entry(Trash2, "Remove folder", "destructive")}
  </>
);
const ofItem = (
  <>
    {entry(ArrowUpRight, "Open")}
    {entry(PanelRight, "Open to the side")}
    <DropdownMenuSeparator />
    {entry(Pencil, "Rename")}
    {entry(SmilePlus, "Change icon")}
    {entry(StarOff, "Remove from favourites")}
    {entry(FilePlus2, "Add a sub-page")}
    <DropdownMenuSeparator />
    {inside(FolderInput, "Move to", places)}
    {entry(Copy, "Duplicate")}
    {entry(UserPlus, "Share…")}
    {entry(LayoutTemplate, "Save as a template")}
    {entry(Plug, "Connect to…")}
    <DropdownMenuItem icon={<ServiceLogo id="slack" size={15} />}>Share in Slack…</DropdownMenuItem>
    {entry(Link2, "Copy link")}
    <DropdownMenuSeparator />
    {entry(Trash2, "Move to trash", "destructive")}
  </>
);
function Example() {
  const box = useRef<HTMLDivElement>(null),
    project = projects[0]!,
    folder = folders[0]!;
  // Shown open: the same event a right-click sends, on the third row.
  useEffect(() => {
    const row = box.current!.querySelector(".on")!,
      r = row.getBoundingClientRect();
    row.dispatchEvent(
      new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: r.right - 60,
        clientY: r.top + 22,
      }),
    );
  }, []);
  return (
    <div ref={box}>
      <p className="cap">Right-click a project, a folder, a page or the empty space: each has its own menu</p>
      <div className="panel">
        <ContextMenu items={ofProject}>
          <div className="line">
            <Glyph icon={project.icon} size={18} />
            <span>{project.name}</span>
          </div>
        </ContextMenu>
        <ContextMenu items={ofFolder}>
          <div className="line">
            <FolderMark color={folder.color} size={18} />
            <span>{folder.name}</span>
          </div>
        </ContextMenu>
        {list("caching", "arch", "cache").map((item, n) => (
          <ContextMenu key={item.id} items={ofItem}>
            <div className={n ? "line" : "line on"}>
              <ItemMark item={item} size={18} />
              <span>{item.name}</span>
            </div>
          </ContextMenu>
        ))}
        <ContextMenu items={ground}>
          <div className="free">Empty space</div>
        </ContextMenu>
      </div>
    </div>
  );
}
export default Example;
