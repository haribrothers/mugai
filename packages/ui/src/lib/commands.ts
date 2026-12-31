import type { ReactNode } from "react";
import type { MarkedItem } from "../parts/item-mark";

export interface PaletteEntry {
  id: string;
  /** The heading it stands under: "Create", "Go to". */
  group: string;
  /** Starts with a verb, or is the name of a place. */
  label: string;
  hint?: string;
  /** For something of the workspace: its own mark. */
  item?: MarkedItem;
  /** For everything else: an icon of 16. */
  mark?: ReactNode;
  /** Its shortcut, as Kbd takes it. */
  keys?: string[];
  /** More words to find it by: "theme" for Dark mode. */
  words?: string;
}
export interface PaletteSources {
  /** What was opened last, newest first. */
  recent: readonly PaletteEntry[];
  /** Opens the assistant. Left out where it is switched off. */
  ask?: PaletteEntry;
  commands: readonly PaletteEntry[];
  /** The things that match, best first. */
  found?: readonly PaletteEntry[];
  /** Leads to the full list of results. */
  every?: PaletteEntry;
  /** Sends what was typed to the assistant. */
  askThis?: PaletteEntry;
  /** Makes a new page with the typed words as its name. */
  make?: PaletteEntry;
}

const question = /\?$|^(what|why|how|who|when|where|which|is|are|did|does|summari[sz]e|draw|make|write)\b/i;

/** What the palette lists for what is typed. Without words the last things come first. After ">" there are only commands. A question goes to the assistant first, and a command by its name comes first when no thing is called that. */
export function paletteList(typed: string, from: PaletteSources): PaletteEntry[] {
  const { recent, ask, commands, found = [], every, askThis, make } = from;
  const text = typed.trim().toLowerCase();
  const some = (...list: (PaletteEntry | undefined)[]) => list.filter((e) => e !== undefined);
  if (!text) return [...recent.slice(0, 6), ...some(ask), ...commands];
  const parts = text.replace(/^>/, "").split(/\s+/).filter(Boolean);
  const has = (name: string) => parts.every((word) => name.toLowerCase().includes(word));
  const fit = [...some(ask), ...commands].filter((c) => has(`${c.label} ${c.words ?? ""} ${c.group}`));
  if (text.startsWith(">")) return fit;
  const named = found.some((e) => has(e.label)) ? [] : fit.filter((c) => has(c.label));
  const asks = question.test(text);
  return [
    ...(asks ? some(askThis) : []),
    ...named,
    ...found.slice(0, 10),
    ...(found.length ? some(every) : []),
    ...fit.filter((c) => !named.includes(c)),
    ...(asks ? [] : some(askThis)),
    ...some(make),
  ];
}
