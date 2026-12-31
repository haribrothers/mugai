import { Shapes, Shuffle, Smile, Trash2 } from "lucide-react";
import { type ReactElement, useMemo, useState } from "react";
import { tabKeys } from "#lib/keys";
import { type Tint, tints } from "#lib/types";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Popover, PopoverContent, PopoverTrigger } from "#ui/popover";
import { emojiGroups } from "../icons/emoji.generated";
import { iconGroups } from "../icons/icons.generated";
import { SmallButton } from "./copyable";
import { drawnNames, Glyph, iconId, readIcon, tintColor } from "./glyph";

const emojiList = emojiGroups.map(([name, all]) => {
  const list = all.split("|").map((line) => {
    const gap = line.indexOf(" ");
    return [line.slice(0, gap), line.slice(gap + 1)] as const;
  });
  return [name, list] as const;
});
const everyEmoji = emojiList.flatMap(([, list]) => list);
/** The picture on each group's button. */
const faces: Record<string, string> = {
  Things: "💡",
  Faces: "🙂",
  People: "👋",
  Nature: "🌿",
  Food: "🍲",
  Travel: "🚗",
  Activities: "🎯",
  Signs: "✅",
  Flags: "🏁",
};
/** As many as fit in one row. */
const keep = 9;
const anyOf = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)] as T;

export interface IconPanelProps {
  /** The current icon: the emoji itself, or "i:<name>:<colour>" for a drawn one. */
  value?: string;
  /** `done` is false for a new colour of the current icon: the panel then stays open. */
  onPick: (icon: string, done: boolean) => void;
  /** Shows Remove icon. Leave it out when there must be one. */
  onRemove?: () => void;
  /** The last ones used, the newest first. */
  recent?: readonly string[];
  /** The new list after a pick, to keep on this device. */
  onRecent?: (icons: string[]) => void;
}
/** Emoji and drawn icons, with search, colours and the last ones used. */
export function IconPanel({ value, onPick, onRemove, recent = [], onRecent }: IconPanelProps) {
  const words = useWords();
  const now = readIcon(value);
  const [tab, setTab] = useState<"emoji" | "drawn">(now ? "drawn" : "emoji");
  const [typed, setTyped] = useState("");
  const [group, setGroup] = useState("Things");
  const [tint, setTint] = useState<Tint>((now?.tint as Tint) ?? "green");
  // The row stays as it was when the panel opened, so nothing moves under the pointer.
  const [last] = useState(recent);

  const asked = typed.toLowerCase().trim();
  const searching = asked !== "";
  const emoji = useMemo(() => {
    const parts = asked.split(/\s+/);
    if (asked) return everyEmoji.filter(([, name]) => parts.every((p) => name.includes(p))).slice(0, 117);
    return emojiList.find(([name]) => name === group)?.[1] ?? [];
  }, [asked, group]);
  const drawn = useMemo(() => {
    const parts = asked.split(/\s+/);
    if (!asked) return iconGroups;
    return iconGroups
      .map(([name, list]) => [name, list.filter((x) => parts.every((p) => x[2].includes(p)))] as const)
      .filter(([, list]) => list.length);
  }, [asked]);

  const pick = (icon: string) => {
    onRecent?.([icon, ...recent.filter((x) => x !== icon)].slice(0, keep));
    onPick(icon, true);
  };
  const surprise = () =>
    pick(tab === "emoji" ? anyOf(everyEmoji)[0] : iconId(anyOf(drawnNames), anyOf(tints.slice(1))));
  const cell =
    "grid size-8 place-items-center rounded-control transition-colors duration-fast hover:bg-hover";
  const heading = "pt-1 pb-0.5 text-tiny text-muted-foreground";
  const find = tab === "emoji" ? words.icons.findEmoji : words.icons.findDrawn;

  return (
    <div className="w-[308px] text-ui">
      <div className="mb-2 flex items-center gap-1">
        <div className="flex gap-1" role="tablist" aria-label={words.icons.kind} onKeyDown={tabKeys}>
          {(
            [
              ["emoji", words.icons.emoji, Smile],
              ["drawn", words.icons.drawn, Shapes],
            ] as const
          ).map(([id, name, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              className={cn(
                "flex h-7 items-center gap-1.5 rounded-control px-2.5 text-meta font-medium",
                tab === id ? "bg-nav-active" : "text-muted-foreground hover:bg-hover",
              )}
            >
              <Icon size={14} />
              {name}
            </button>
          ))}
        </div>
        <span className="flex-1" />
        <SmallButton label={words.icons.surprise} onClick={surprise}>
          <Shuffle size={14} />
        </SmallButton>
        {onRemove && (
          <SmallButton label={words.icons.remove} onClick={onRemove} className="hover:text-danger-text">
            <Trash2 size={14} />
          </SmallButton>
        )}
      </div>
      <input
        // biome-ignore lint/a11y/noAutofocus: the panel opens to search in, so its field has the cursor
        autoFocus
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        placeholder={find}
        aria-label={find}
        className="mb-2 h-8 w-full rounded-control border border-input bg-surface px-2.5 outline-none placeholder:text-placeholder focus:border-ring focus-visible:outline-none"
      />
      {tab === "drawn" && (
        <div className="mb-2 flex justify-between px-0.5" role="group" aria-label={words.icons.colour}>
          {tints.map((t) => (
            <button
              key={t}
              type="button"
              aria-label={words.tints[t]}
              title={words.tints[t]}
              aria-pressed={tint === t}
              onClick={() => {
                setTint(t);
                if (now) onPick(iconId(now.name, t), false);
              }}
              className={cn("grid size-7 place-items-center rounded-full", tint === t && "ring-2 ring-ring")}
            >
              <span
                className="size-4 rounded-full"
                style={{ background: t === "ink" ? "var(--foreground)" : tintColor(t) }}
              />
            </button>
          ))}
        </div>
      )}
      {tab === "emoji" && !searching && (
        <div
          className="mb-1 flex justify-between border-b border-border pb-1.5"
          role="group"
          aria-label={words.icons.group}
        >
          {emojiList.map(([name]) => (
            <button
              key={name}
              type="button"
              aria-label={words.icons.groups[name] ?? name}
              title={words.icons.groups[name] ?? name}
              aria-pressed={group === name}
              onClick={() => setGroup(name)}
              className={cn(
                "grid size-7 place-items-center rounded-control text-body leading-none",
                group === name
                  ? "bg-nav-active"
                  : "opacity-60 grayscale-[0.4] hover:bg-hover hover:opacity-100",
              )}
            >
              {faces[name]}
            </button>
          ))}
        </div>
      )}
      <div className="ring-in -mr-2 h-[248px] overflow-y-auto pr-2">
        {!searching && last.length > 0 && (
          <>
            <h3 className={heading}>{words.icons.last}</h3>
            <div className="grid grid-cols-9">
              {last.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  aria-label={words.icons.use(readIcon(icon)?.name ?? icon)}
                  onClick={() => pick(icon)}
                  className={cell}
                >
                  <Glyph icon={icon} size={20} />
                </button>
              ))}
            </div>
          </>
        )}
        {tab === "emoji" && (
          <>
            <h3 className={heading}>
              {searching ? words.icons.found : (words.icons.groups[group] ?? group)}
            </h3>
            <div className="grid grid-cols-9">
              {emoji.map(([icon, name]) => (
                <button
                  key={icon}
                  type="button"
                  aria-label={name}
                  title={name}
                  onClick={() => pick(icon)}
                  className={cn(cell, "text-title leading-none", value === icon && "bg-nav-active")}
                >
                  {icon}
                </button>
              ))}
            </div>
          </>
        )}
        {tab === "drawn" &&
          drawn.map(([name, list]) => (
            <section
              key={name}
              style={{
                contentVisibility: "auto",
                containIntrinsicSize: `auto ${24 + Math.ceil(list.length / keep) * 32}px`,
              }}
            >
              <h3 className={heading}>{words.icons.groups[name] ?? name}</h3>
              <div className="grid grid-cols-9">
                {list.map(([id, Icon, name]) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={name}
                    title={name}
                    onClick={() => pick(iconId(id, tint))}
                    className={cn(cell, now?.name === id && "bg-nav-active")}
                    style={{ color: tintColor(tint) }}
                  >
                    <Icon size={18} strokeWidth={1.8} />
                  </button>
                ))}
              </div>
            </section>
          ))}
        {searching && !(tab === "emoji" ? emoji : drawn).length && (
          <p className="py-8 text-center text-muted-foreground">
            {tab === "emoji" ? words.icons.noEmoji(typed) : words.icons.noDrawn(typed)}
          </p>
        )}
      </div>
    </div>
  );
}

export interface IconPickerProps extends Pick<IconPanelProps, "value" | "onRemove" | "recent" | "onRecent"> {
  /** Runs when an icon is picked, and when a drawn icon gets another colour. */
  onPick: (icon: string) => void;
  /** The button that opens it, usually the icon itself. */
  children: ReactElement;
  /** Which edge of the button it lines up with. Default: "start". */
  align?: "start" | "center" | "end";
}
export function IconPicker({ onPick, onRemove, children, align = "start", ...panel }: IconPickerProps) {
  const words = useWords();
  const [open, setOpen] = useState(false);
  const remove = () => {
    onRemove?.();
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen} align={align}>
      <PopoverTrigger render={children} />
      <PopoverContent className="w-auto p-2.5" aria-label={words.icons.title}>
        <IconPanel
          {...panel}
          onPick={(icon, done) => {
            onPick(icon);
            if (done) setOpen(false);
          }}
          onRemove={onRemove && remove}
        />
      </PopoverContent>
    </Popover>
  );
}
