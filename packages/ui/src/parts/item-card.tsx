import { MoreHorizontal } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { ContextMenu } from "#ui/context-menu";
import { DropdownMenu } from "#ui/dropdown-menu";
import { DropMark, useCarry, useDrop } from "./carry";
import { reveal } from "./icon-button";
import { ItemMark, type MarkedItem } from "./item-mark";
import { type ItemPicture, ItemThumb } from "./item-thumb";
import { NameField } from "./name-field";

/** What a card and a row have in common. */
export interface ItemViewProps {
  id: string;
  name: string;
  item: MarkedItem;
  /** When it was last changed, in words: "2 h ago". */
  when: string;
  /** Opens it. The event says which keys were down, for picking several. */
  onOpen: (e: MouseEvent<HTMLElement>) => void;
  /** What can be done with it, as menu items: behind the dots, and on a right click. */
  menu: ReactNode;
  /** It is one of those that are picked. */
  picked?: boolean;
  /** It was just dropped here. */
  landed?: boolean;
  /** Lets other things be dropped before or after it. For lists that people put in order themselves. */
  order?: boolean;
  /** Its name is being typed. */
  renaming?: boolean;
  /** Gets the new name, or nothing when the old one stays. */
  onRename?: (name?: string) => void;
}
export interface ItemCardProps extends ItemViewProps {
  picture: ItemPicture;
  /** Takes the place of the line with kind and time. */
  note?: ReactNode;
}
export interface ItemRowProps extends ItemViewProps {
  /** How many pages it holds. */
  pages?: number;
  /** Shown before the kind and the time. */
  note?: ReactNode;
}

const takesPages = (item: MarkedItem) => item.type === "page" || item.type === "runbook";
function useItem({ id, item }: ItemViewProps, edges?: "x" | "y") {
  const carry = useCarry(id);
  const drop = useDrop(`${takesPages(item) ? "page" : "item"}:${id}`, edges);
  return { carried: carry.carried, zone: drop.zone, props: { ...drop.props, ...carry.props } };
}

function Options({ name, menu }: { name: string; menu: ReactNode }) {
  const words = useWords().card;
  return (
    <DropdownMenu
      align="end"
      className="min-w-52"
      trigger={
        <button
          type="button"
          aria-label={words.options(name)}
          className="reach grid size-7 place-items-center rounded-control text-muted-foreground hover:bg-hover"
        >
          <MoreHorizontal size={15} aria-hidden="true" />
        </button>
      }
    >
      {menu}
    </DropdownMenu>
  );
}
/** The name, or the field to type another one. */
function Name({ name, renaming, onRename }: ItemViewProps) {
  if (!renaming) return <span className="truncate">{name}</span>;
  return <NameField value={name} onDone={(next) => onRename?.(next && next !== name ? next : undefined)} />;
}

/** An item as a card: a real look inside it, then its name. */
export function ItemCard(props: ItemCardProps) {
  const { name, item, when, onOpen, menu, picked, landed, order, renaming, picture, note } = props;
  const words = useWords();
  const { carried, zone, props: grips } = useItem(props, order ? "x" : undefined);
  const Main = renaming ? "div" : "button";
  return (
    <div {...grips} className={cn("group/card relative min-w-0 transition-opacity", carried && "opacity-35")}>
      <ContextMenu items={menu}>
        {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: a larger place for the pointer; the name below is the button */}
        <div
          onClick={onOpen}
          className={cn(
            "cursor-pointer overflow-hidden rounded-card border bg-surface transition-colors duration-fast group-hover/card:border-input-hover",
            picked ? "border-ring ring-2 ring-ring" : "border-border",
            landed && "landed",
          )}
        >
          <ItemThumb picture={picture} className="h-32" />
        </div>
        <div className="mt-2 flex h-9 items-center gap-2.5">
          <Main
            {...(renaming ? {} : { type: "button" as const, onClick: onOpen })}
            aria-pressed={picked && !renaming ? true : undefined}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-badge text-left"
          >
            <ItemMark item={item} size={20} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="flex font-medium">
                <Name {...props} />
              </span>
              <span className="block truncate text-meta text-muted-foreground">
                {note ?? words.card.about(words.kinds[item.type], when)}
              </span>
            </span>
          </Main>
          <span data-no-drag="" className={reveal("card")}>
            <Options name={name} menu={menu} />
          </span>
        </div>
      </ContextMenu>
      <DropMark zone={zone} axis="x" className={zone === "into" ? "rounded-card" : undefined} />
    </div>
  );
}

/** The same item on one line. It goes in a list. */
export function ItemRow(props: ItemRowProps) {
  const { name, item, when, onOpen, menu, picked, landed, order, renaming, pages, note } = props;
  const words = useWords();
  const { carried, zone, props: grips } = useItem(props, order ? "y" : undefined);
  const Main = renaming ? "div" : "button";
  return (
    <li
      {...grips}
      className={cn(
        "group/row relative h-10 border-b border-border hover:bg-hover pointer-coarse:h-touch-min",
        picked && "bg-accent-subtle",
        carried && "opacity-35",
        landed && "landed",
      )}
    >
      <ContextMenu items={menu} className="flex h-full items-center gap-2.5 px-2">
        <Main
          {...(renaming ? {} : { type: "button" as const, onClick: onOpen })}
          aria-pressed={picked && !renaming ? true : undefined}
          className="flex h-full min-w-0 flex-1 items-center gap-2.5 text-left outline-offset-[-2px]"
        >
          <ItemMark item={item} size={18} />
          <span className="flex min-w-0 font-medium">
            <Name {...props} />
          </span>
          {Boolean(pages) && (
            <span className="shrink-0 text-meta text-muted-foreground">{words.card.pages(pages ?? 0)}</span>
          )}
        </Main>
        {note}
        <span className="w-24 text-meta text-muted-foreground max-md:hidden">{words.kinds[item.type]}</span>
        <span className="w-24 text-meta text-muted-foreground">{when}</span>
        <span data-no-drag="" className={reveal("row")}>
          <Options name={name} menu={menu} />
        </span>
      </ContextMenu>
      <DropMark zone={zone} />
    </li>
  );
}
