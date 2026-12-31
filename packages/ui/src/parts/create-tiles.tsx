import { ChevronDown, Folder, FolderPlus, Layers, LayoutTemplate, Plus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { move } from "#lib/motion";
import type { KindName } from "#lib/types";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "#ui/dropdown-menu";
import { Glyph } from "./glyph";
import { type ItemPicture, ItemThumb } from "./item-thumb";
import { kindIcons } from "./kind";
import { PriorityMark } from "./priority-mark";

/** The ten kinds of item, and the two things that hold them. */
export type CreateTile = KindName | "project" | "folder";
const tiles = [
  "page",
  "canvas",
  "table",
  "pad",
  "issue",
  "runbook",
  "secret",
  "voice",
  "file",
  "cards",
  "project",
  "folder",
] as const satisfies readonly CreateTile[];
const icons = { ...kindIcons, project: Layers, folder: Folder };
/** The ground and the ink of a tile. */
const paints = (tile: CreateTile) =>
  tile === "folder"
    ? { "--ground": "var(--marigold-subtle)", "--ink": "var(--marigold-text)" }
    : { "--ground": `var(--obj-${tile})`, "--ink": `var(--obj-${tile}-ink)` };

export interface CreateTilesProps {
  /** What stands in the panel of a tile: TemplateTiles, a NameForm, a recorder. */
  panel: (tile: CreateTile) => ReactNode;
  /** Beside the panel's name: where the new thing goes. */
  place?: (tile: CreateTile) => ReactNode;
  /** Opens the page with all templates. */
  onTemplates: () => void;
  /** The tile whose panel is open, or null. Left out, the block keeps that itself. */
  open?: CreateTile | null;
  /** The one that is open at first. */
  defaultOpen?: CreateTile;
  onOpenChange?: (open: CreateTile | null) => void;
}

/** Home's create block: everything that can be made, one press away. Twelve places, so that every row is full, and the templates on a line of their own. The style sheet draws it in the way of the style. */
export function CreateTiles(props: CreateTilesProps) {
  const words = useWords();
  const says = words.create;
  const [own, setOwn] = useState<CreateTile | null>(props.defaultOpen ?? null);
  const on = props.open === undefined ? own : props.open;
  const row = useRef<HTMLDivElement>(null);
  const panel = useId();
  const setOn = (next: CreateTile | null) => {
    setOwn(next);
    props.onOpenChange?.(next);
  };
  const names = { ...words.kinds, project: says.project, folder: says.folder };
  /** Closes the panel, and gives the focus back to its tile. */
  const close = () => {
    row.current?.querySelector<HTMLElement>(`[data-tile="${on}"]`)?.focus();
    setOn(null);
  };
  return (
    <section aria-label={says.label} className="@container">
      <div ref={row} className="create-tiles ring-in">
        {tiles.map((tile) => {
          const Icon = icons[tile];
          return (
            <button
              key={tile}
              type="button"
              data-tile={tile}
              aria-expanded={on === tile}
              aria-controls={on === tile ? panel : undefined}
              onClick={() => setOn(on === tile ? null : tile)}
              className={cn("create-tile", on === tile && "is-on")}
              style={paints(tile) as CSSProperties}
            >
              <span className="create-icon">
                <Icon aria-hidden="true" />
              </span>
              <span className="create-name">{names[tile]}</span>
            </button>
          );
        })}
        <button type="button" onClick={props.onTemplates} className="create-more">
          <LayoutTemplate aria-hidden="true" />
          <span className="truncate">{says.templates}</span>
          <span className="truncate font-normal text-muted-foreground max-md:hidden">{says.ready}</span>
        </button>
      </div>
      <AnimatePresence initial={false} mode="wait">
        {on && (
          <motion.div
            key={on}
            id={panel}
            role="region"
            aria-label={says.fresh(names[on])}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={move.base}
            onKeyDown={(e) => {
              // A menu inside is drawn elsewhere, and closes itself with the same key.
              if (e.key === "Escape" && e.currentTarget.contains(e.target as Node)) close();
            }}
            className="mt-3 rounded-card border border-border bg-surface-2 p-4"
          >
            <div className="mb-3 flex h-7 items-center gap-2">
              <h2 className="font-semibold">{says.fresh(names[on])}</h2>
              <span className="flex-1" />
              {props.place?.(on)}
              <button
                type="button"
                aria-label={says.close}
                onClick={close}
                className="reach grid size-7 place-items-center rounded-control text-muted-foreground hover:bg-hover"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
            {props.panel(on)}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export interface TemplateTile {
  id: string;
  name: string;
  hint: string;
  icon?: string;
  picture?: ItemPicture;
  /** For an issue: only its priority shows. */
  priority?: number;
}
export interface TemplateTilesProps {
  /** What a kind can start as. The first one is the empty one. */
  list: readonly TemplateTile[];
  onPick: (id: string) => void;
}
/** What a kind can start as: empty first, then its templates. The empty one takes the focus, so Enter makes it. */
export function TemplateTiles({ list, onPick }: TemplateTilesProps) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  return (
    <div className="no-bar -mx-1.5 -mt-0.5 flex gap-4 overflow-x-auto px-1.5 pt-1.5 pb-2">
      {list.map((one, i) => (
        <button
          key={one.id}
          ref={i ? undefined : first}
          type="button"
          onClick={() => onPick(one.id)}
          className="group/tile w-[168px] shrink-0 rounded-card text-left outline-offset-4"
        >
          <span
            className={cn(
              "relative mb-2 block h-[104px] overflow-hidden rounded-card border border-border transition-[translate,border-color] duration-base ease-standard group-hover/tile:-translate-y-0.5 group-hover/tile:border-input-hover",
              !i && "border-dashed border-input",
            )}
          >
            {i && one.picture ? (
              <ItemThumb picture={one.picture} className="size-full" />
            ) : (
              <span className="grid size-full place-items-center bg-surface text-muted-foreground transition-colors duration-fast group-hover/tile:text-foreground">
                {i ? (
                  <PriorityMark priority={one.priority ?? 0} size={26} />
                ) : (
                  <Plus size={24} strokeWidth={1.6} aria-hidden="true" />
                )}
              </span>
            )}
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            {one.icon && <Glyph icon={one.icon} size={15} />}
            <span className="truncate">{one.name}</span>
          </span>
          <span className="block text-meta text-muted-foreground">{one.hint}</span>
        </button>
      ))}
    </div>
  );
}

export interface NameFormProps {
  /** Stands in the empty field: "Name the project". */
  hint: string;
  /** What the button makes: "Create project". */
  button: string;
  /** Gets the name, which may be empty. */
  onDone: (name: string) => void;
  disabled?: boolean;
  /** Between the field and the button, such as the project a folder goes in. */
  children?: ReactNode;
}
/** A project or a folder needs only a name. */
export function NameForm({ hint, button, onDone, disabled, children }: NameFormProps) {
  const words = useWords().create;
  const [name, setName] = useState("");
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!disabled) onDone(name.trim());
  };
  return (
    <form className="flex min-h-24 flex-wrap items-center gap-2" onSubmit={send}>
      <input
        // biome-ignore lint/a11y/noAutofocus: a press on the tile asked for this field
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        aria-label={words.name}
        placeholder={hint}
        className="h-10 min-w-52 flex-1 rounded-control border border-input bg-surface px-3 placeholder:text-placeholder"
      />
      {children}
      <Button type="submit" disabled={disabled}>
        {button}
      </Button>
    </form>
  );
}

export interface CreatePlace {
  id: string;
  name: string;
  /** Its icon, of 14. */
  mark: ReactNode;
  /** How many folders it lies in. A project is 0. */
  depth?: number;
}
export interface PlaceButtonProps {
  places: readonly CreatePlace[];
  /** The id of the place, or nothing for no project. */
  value?: string;
  onChange: (id?: string) => void;
  /** Leaves out "No project", for things that need one. */
  needed?: boolean;
}
/** Where a new thing goes. */
export function PlaceButton({ places, value, onChange, needed }: PlaceButtonProps) {
  const words = useWords().create;
  const here = places.find((place) => place.id === value);
  return (
    <DropdownMenu
      align="end"
      trigger={
        <button
          type="button"
          aria-label={words.where(here?.name ?? words.choose)}
          className="reach flex h-7 min-w-0 items-center gap-1.5 rounded-control px-2 text-meta text-muted-foreground hover:bg-hover hover:text-foreground"
        >
          {here?.mark ?? <FolderPlus size={14} aria-hidden="true" />}
          <span className="truncate">{here?.name ?? words.choose}</span>
          <ChevronDown size={12} aria-hidden="true" className="shrink-0 text-muted-foreground" />
        </button>
      }
    >
      {places.map((place) => (
        <DropdownMenuItem
          key={place.id}
          label={place.name}
          icon={<span style={{ marginLeft: (place.depth ?? 0) * 14 }}>{place.mark}</span>}
          onClick={() => onChange(place.id)}
        >
          {place.name}
        </DropdownMenuItem>
      ))}
      {!needed && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onChange(undefined)}>{words.nowhere}</DropdownMenuItem>
        </>
      )}
    </DropdownMenu>
  );
}
