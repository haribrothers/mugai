import {
  CalendarDays,
  FolderPlus,
  House,
  Inbox,
  type LucideIcon,
  Milestone,
  Moon,
  PenLine,
  Plus,
  Search,
  Sparkles,
  SquareTerminal,
  Sun,
} from "lucide-react";
import { useState } from "react";
import { Button, CommandPalette, Kbd, KindIcon, type PaletteEntry, paletteList } from "../../src";
import { items, list, type SampleItem } from "../data";

export const about = { group: "Overlays", order: 6, height: 660, floats: true } as const;

const thing = (group: string, hint: string, item: SampleItem): PaletteEntry => ({
  id: item.id,
  group,
  label: item.name,
  hint,
  item,
});
const command = (
  id: string,
  group: string,
  label: string,
  Icon: LucideIcon,
  rest?: Partial<PaletteEntry>,
): PaletteEntry => ({ id, group, label, mark: <Icon size={16} />, ...rest });
const recent = [
  thing("Recent", "Page", items.caching),
  thing("Recent", "Canvas", items.arch),
  thing("Recent", "Issue", items.cache),
  thing("Recent", "Scratchpad", items.costs),
];
const kinds = [
  ["page", "New page"],
  ["canvas", "New canvas"],
  ["table", "New table"],
  ["pad", "New scratchpad"],
  ["issue", "New issue"],
] as const;
const commands: PaletteEntry[] = [
  ...kinds.map(([type, label]) => ({
    id: `new-${type}`,
    group: "Create",
    label,
    mark: <KindIcon type={type} />,
    words: "create add make",
  })),
  command("project", "Create", "New project", FolderPlus),
  command("capture", "Create", "Write something down", PenLine, {
    keys: ["alt", "Space"],
    words: "quick capture note",
  }),
  command("home", "Go to", "Home", House, { keys: ["G", "then", "H"] }),
  command("inbox", "Go to", "Inbox", Inbox, { keys: ["G", "then", "I"] }),
  command("today", "Go to", "Today", CalendarDays, { keys: ["G", "then", "D"] }),
  command("roadmap", "Go to", "Roadmap", Milestone, { keys: ["G", "then", "R"] }),
  command("terminal", "Terminal", "Open the terminal", SquareTerminal, { words: "shell console" }),
  command("light", "Look", "Light mode", Sun, { words: "theme appearance" }),
  command("dark", "Look", "Dark mode", Moon, { words: "theme appearance" }),
];
const ask = command("ask", "Ask AI", "Ask AI about what is on screen", Sparkles, { keys: ["mod", "J"] });
const all = list("arch", "caching", "retries", "costs", "webhook", "runbook", "cache");

export default function Example() {
  const [open, setOpen] = useState(true);
  return (
    <div className="col" style={{ justifyItems: "start" }}>
      <Button
        size="sm"
        variant="outline"
        startIcon={<Search />}
        endIcon={<Kbd keys={["mod", "K"]} />}
        onClick={() => setOpen(true)}
      >
        Search
      </Button>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        list={(typed) => {
          const said = typed.trim();
          return paletteList(typed, {
            recent,
            ask,
            commands,
            found: all
              .filter((item) => item.name.toLowerCase().includes(said.toLowerCase()))
              .map((item) => thing("Items", "", item)),
            every: command("every", "Items", "Show all results", Search, {
              hint: "With ways to narrow them down",
            }),
            askThis: command("ask-this", "Ask AI", `Ask: ${said}`, Sparkles),
            make: command("make", "Create", `New page called "${said}"`, Plus),
          });
        }}
        onRun={() => {}}
      />
    </div>
  );
}
