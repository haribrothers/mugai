import { ChevronRight, MoreHorizontal, Plus } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useRef,
  useState,
} from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { ContextMenu } from "#ui/context-menu";
import { DropdownMenu } from "#ui/dropdown-menu";
import { DropMark, useCarry, useDrop } from "./carry";
import { FolderMark } from "./folder-mark";
import { Glyph } from "./glyph";
import { reveal } from "./icon-button";
import { ItemMark, type MarkedItem } from "./item-mark";
import { NameField } from "./name-field";

interface AnyRow {
  id: string;
  name: string;
  href: string;
}
export interface ProjectRow extends AnyRow {
  kind: "project";
  icon: string;
  rows: readonly TreeRow[];
}
export interface FolderRow extends AnyRow {
  kind: "folder";
  color?: string;
  /** Its own icon, in place of the folder. */
  icon?: string;
  rows: readonly TreeRow[];
}
export interface ItemTreeRow extends AnyRow {
  kind: "item";
  item: MarkedItem;
  /** Its sub-pages. */
  rows?: readonly TreeRow[];
}
export type TreeRow = FolderRow | ItemTreeRow;
export type AnyTreeRow = ProjectRow | TreeRow;

export interface SidebarProps {
  favourites?: readonly ItemTreeRow[];
  projects: readonly ProjectRow[];
  /** What is in no project. */
  loose: readonly ItemTreeRow[];
  /** The ids of what is open. */
  open: ReadonlySet<string>;
  onOpenChange: (id: string, open: boolean) => void;
  /** The id of what is on screen. */
  current?: string;
  /** Goes to a row. Left out, its link does. */
  onGo?: (row: AnyTreeRow) => void;
  /** The ids of the picked rows. Projects can't be picked. */
  picked?: readonly string[];
  onPick?: (ids: string[]) => void;
  /** The id of the row whose name is being typed. */
  renaming?: string;
  /** Starts typing a name, or ends it with nothing. */
  onRenaming?: (id?: string) => void;
  onRename?: (id: string, name: string) => void;
  /** The menu for these rows: one, or all that are picked. With none it is for the empty ground. */
  menu: (ids: readonly string[]) => ReactNode;
  /** What can be added to a project or a folder, as menu items. */
  add?: (row: ProjectRow | FolderRow) => ReactNode;
  /** Adds a sub-page at once. */
  onAddPage?: (row: ItemTreeRow) => void;
  onAddProject?: () => void;
  /** Adds a page that is in no project. */
  onAddLoose?: () => void;
  /** The ids of what was just moved. They flash once, so the eye finds them. */
  landed?: readonly string[];
}

const takesPages = (row: ItemTreeRow) => row.item.type === "page" || row.item.type === "runbook";
/** What a row is called as a place to drop things on. */
const dropKey = (row: AnyTreeRow) =>
  `${row.kind === "item" && takesPages(row) ? "page" : row.kind}:${row.id}`;
/** Whether a row can be seen, with everything above it open. */
const seen = (rows: readonly AnyTreeRow[], id: string, open: ReadonlySet<string>): boolean =>
  rows.some((r) => r.id === id || (open.has(r.id) && seen(r.rows ?? [], id, open)));

/** Everything a workspace has as one tree. Give it a wrapper with the ground, the width and the room at its sides. */
export function Sidebar(props: SidebarProps) {
  const { favourites = [], projects, loose, open, onOpenChange, picked = [], onPick, renaming } = props;
  const words = useWords().sidebar;
  const box = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<string>();
  const anchor = useRef("");
  const touched = useRef("");
  const drop = useDrop("loose:all");

  // A favourite is on screen twice. Its name is typed where it was asked for.
  const starred = favourites.some((r) => r.id === renaming);
  const inFavourites =
    starred && (touched.current === "favourites" || !seen([...projects, ...loose], renaming ?? "", open));

  /** Command-click adds one row, Shift-click everything in between. A plain click lets go of them. */
  const pickClick = (e: MouseEvent, id: string) => {
    if (!onPick) return false;
    const last = anchor.current;
    if (e.shiftKey && last) {
      const rows = [...(box.current?.querySelectorAll<HTMLElement>("[data-pick]") ?? [])];
      const all = rows.map((row) => row.dataset.pick ?? "");
      const ends = [all.indexOf(last), all.indexOf(id)];
      onPick([...new Set(all.slice(Math.min(...ends), Math.max(...ends) + 1))]);
      return true;
    }
    anchor.current = id;
    if (e.metaKey || e.ctrlKey) {
      onPick(picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id]);
      return true;
    }
    if (picked.length) onPick([]);
    return false;
  };
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const link = e.target as HTMLElement;
    const row = link.closest<HTMLElement>("[data-row]");
    const id = row?.dataset.row;
    if (!row || !id || link.tagName !== "A") return;
    const links = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-row] > a")];
    const step = (by: number) => links[links.indexOf(link) + by]?.focus();
    const does: Record<string, () => void> = {
      ArrowDown: () => step(1),
      ArrowUp: () => step(-1),
      ArrowRight: () => onOpenChange(id, true),
      ArrowLeft: () => onOpenChange(id, false),
      F2: () => props.onRenaming?.(id),
      " ": () => {
        if (!row.dataset.pick) return;
        anchor.current = id;
        onPick?.(picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id]);
      },
    };
    if (e.key === "Escape" && picked.length) onPick?.([]);
    const act = does[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  };
  const tree: Tree = { ...props, picked, pickClick };
  const rows = (list: readonly AnyTreeRow[], depth = 0) =>
    list.map((row) => <Branch key={row.id} row={row} depth={depth} tree={tree} typing={!inFavourites} />);

  return (
    <ContextMenu
      className="min-h-full"
      items={props.menu(
        target === undefined ? [] : picked.length > 1 && picked.includes(target) ? picked : [target],
      )}
      onContextMenuCapture={(e) => {
        const id = (e.target as HTMLElement).closest<HTMLElement>("[data-row]")?.dataset.row;
        if (picked.length && !picked.includes(id ?? "")) onPick?.([]);
        setTarget(id);
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: hears the keys of the rows inside it */}
      <div
        ref={box}
        onKeyDown={keys}
        onFocusCapture={(e) => {
          touched.current = e.target.closest<HTMLElement>("[data-part]")?.dataset.part ?? "";
        }}
        onPointerDownCapture={(e) => {
          touched.current = (e.target as HTMLElement).closest<HTMLElement>("[data-part]")?.dataset.part ?? "";
        }}
        className="grid grid-cols-[minmax(0,1fr)] content-start gap-4 pb-6"
      >
        {favourites.length > 0 && (
          <section data-part="favourites" aria-label={words.favourites}>
            <Head name={words.favourites} />
            {favourites.map((row) => (
              <Branch key={row.id} row={row} depth={0} tree={tree} flat typing={inFavourites} />
            ))}
          </section>
        )}
        <section aria-label={words.projects}>
          <Head name={words.projects} label={words.newProject} onAdd={props.onAddProject} />
          {rows(projects)}
        </section>
        <section {...drop.props} aria-label={words.loose} className="relative rounded-control">
          <Head name={words.loose} label={words.newPage} onAdd={props.onAddLoose} />
          {rows(loose)}
          {!loose.length && <p className="px-2 py-1 text-meta text-muted-foreground">{words.dropHere}</p>}
          <DropMark zone={drop.zone} />
        </section>
      </div>
    </ContextMenu>
  );
}

function RowButton({ label, className, ...rest }: { label: string } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={cn(
        "reach grid size-5.5 place-items-center rounded-badge text-muted-foreground hover:bg-muted-hover hover:text-foreground data-popup-open:bg-muted-hover data-popup-open:text-foreground",
        className,
      )}
    />
  );
}
function Head({ name, label, onAdd }: { name: string; label?: string; onAdd?: () => void }) {
  return (
    <div className="flex h-7 items-center pr-1 pl-2 text-tiny font-medium text-muted-foreground">
      <h2 className="flex-1">{name}</h2>
      {label && onAdd && (
        <RowButton label={label} onClick={onAdd}>
          <Plus size={14} aria-hidden="true" />
        </RowButton>
      )}
    </div>
  );
}

interface Tree extends SidebarProps {
  picked: readonly string[];
  pickClick: (e: MouseEvent, id: string) => boolean;
}
interface BranchProps {
  row: AnyTreeRow;
  depth: number;
  tree: Tree;
  /** Without what is inside it. */
  flat?: boolean;
  /** Whether a name is typed in this part of the tree. */
  typing: boolean;
}
function Branch({ row, depth, tree, flat, typing }: BranchProps) {
  const words = useWords().sidebar;
  const rows = flat ? [] : (row.rows ?? []);
  const open = tree.open.has(row.id) && !flat;
  const inside = useDrop(`inside:${row.id}`);
  return (
    <div>
      <Line
        row={row}
        depth={depth}
        tree={tree}
        opens={row.kind !== "item" || rows.length > 0}
        typing={typing}
      />
      {open &&
        rows.map((child) => (
          <Branch key={child.id} row={child} depth={depth + 1} tree={tree} typing={typing} />
        ))}
      {open && !rows.length && row.kind !== "item" && (
        <div
          {...inside.props}
          className="relative flex h-(--row) items-center text-meta text-muted-foreground"
          style={{ paddingLeft: 32 + (depth + 1) * 16 }}
        >
          {words.empty}
          <DropMark zone={inside.zone} />
        </div>
      )}
    </div>
  );
}

function Mark({ row, open }: { row: AnyTreeRow; open: boolean }) {
  if (row.kind === "project") return <Glyph icon={row.icon} size={16} />;
  if (row.kind === "folder") return <FolderMark color={row.color} icon={row.icon} open={open} />;
  return <ItemMark item={row.item} size={16} />;
}

type LineProps = Omit<BranchProps, "flat"> & { opens: boolean };
function Line({ row, depth, tree, opens, typing }: LineProps) {
  const words = useWords().sidebar;
  const { id, name } = row;
  const open = tree.open.has(id) && opens;
  const here = tree.current === id;
  const picked = tree.picked.includes(id);
  const carry = useCarry(id);
  const drop = useDrop(dropKey(row), "y");
  const link = useRef<HTMLAnchorElement>(null);
  const click = (e: MouseEvent) => {
    if (row.kind !== "project" && tree.pickClick(e, id)) return e.preventDefault();
    if (row.kind !== "item") tree.onOpenChange(id, true);
    if (!tree.onGo || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    tree.onGo(row);
  };
  const fold =
    "group-hover/row:opacity-0 group-has-[button.fold:focus-visible]/row:opacity-0 transition-opacity duration-fast";
  return (
    <div
      data-row={id}
      data-pick={row.kind === "project" ? undefined : id}
      {...carry.props}
      {...drop.props}
      className={cn(
        "group/row relative flex h-(--row) touch-pan-y items-center rounded-control pr-1 pl-2 transition-colors duration-fast",
        here ? "bg-nav-active text-foreground" : "hover:bg-hover",
        picked && "bg-ring/15 shadow-[inset_0_0_0_1px_var(--ring)]",
        carry.carried && "opacity-40",
        tree.landed?.includes(id) && "landed",
      )}
    >
      <span aria-hidden="true" className="shrink-0" style={{ width: depth * 16 }} />
      <span className="relative mr-2 grid size-4 shrink-0 place-items-center">
        <span className={cn("grid place-items-center", opens && fold)}>
          <Mark row={row} open={open} />
        </span>
        {opens && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? words.close(name) : words.open(name)}
            onClick={() => tree.onOpenChange(id, !open)}
            className="fold absolute -inset-1 grid place-items-center rounded-badge text-muted-foreground opacity-0 transition-opacity duration-fast group-hover/row:opacity-100 hover:bg-muted-hover hover:text-foreground focus-visible:opacity-100 pointer-coarse:-inset-x-2 pointer-coarse:-inset-y-3.5"
          >
            <ChevronRight
              size={14}
              aria-hidden="true"
              className={cn("transition-transform duration-fast", open && "rotate-90")}
            />
          </button>
        )}
      </span>
      {tree.renaming === id && typing ? (
        <NameField
          value={name}
          onDone={(next, back) => {
            tree.onRenaming?.();
            if (next && next !== name) tree.onRename?.(id, next);
            if (back) setTimeout(() => link.current?.focus(), 0);
          }}
        />
      ) : (
        <a
          ref={link}
          href={row.href}
          draggable={false}
          aria-current={here ? "page" : undefined}
          onClick={click}
          onDoubleClick={(e) => {
            e.preventDefault();
            tree.onRenaming?.(id);
          }}
          className={cn(
            "flex h-full min-w-0 flex-1 items-center rounded-badge pr-1 outline-offset-[-2px] group-focus-within/row:pr-12 group-hover/row:pr-12 group-has-[[data-popup-open]]/row:pr-12 pointer-coarse:pr-12",
            (here || row.kind === "project") && "font-medium",
          )}
        >
          <span className="truncate">{name}</span>
          {picked && <span className="sr-only">{words.picked}</span>}
        </a>
      )}
      <span data-no-drag="" className={cn("absolute inset-y-0 right-1 flex items-center", reveal("row"))}>
        <Tools row={row} tree={tree} />
      </span>
      <DropMark zone={drop.zone} indent={8 + depth * 16} />
    </div>
  );
}

/** Adding and options, at the right end of a row. */
function Tools({ row, tree }: { row: AnyTreeRow; tree: Tree }) {
  const words = useWords().sidebar;
  const plus = <Plus size={14} aria-hidden="true" />;
  return (
    <>
      {row.kind === "item"
        ? takesPages(row) &&
          tree.onAddPage && (
            <RowButton label={words.addPage(row.name)} onClick={() => tree.onAddPage?.(row)}>
              {plus}
            </RowButton>
          )
        : tree.add && (
            <DropdownMenu
              className="min-w-48"
              trigger={<RowButton label={words.addTo(row.name)}>{plus}</RowButton>}
            >
              {tree.add(row)}
            </DropdownMenu>
          )}
      <DropdownMenu
        className="min-w-52"
        trigger={
          <RowButton label={words.options(row.name)}>
            <MoreHorizontal size={14} aria-hidden="true" />
          </RowButton>
        }
      >
        {tree.menu([row.id])}
      </DropdownMenu>
    </>
  );
}
