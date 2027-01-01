import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { FileText, House, Inbox, Library, SquareCheckBig } from "lucide-react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AiAnswer,
  AiQuestion,
  AiTrouble,
  AskBox,
  type AskBoxProps,
  CardNote,
  CarryArea,
  type CarryAreaProps,
  ChangeCard,
  type ChangeCardProps,
  CommandPalette,
  CreateTiles,
  type CreateTilesProps,
  DropdownMenuItem,
  EnterSyncKey,
  Following,
  HomeCard,
  HomeCards,
  ItemCard,
  ItemRow,
  ItemTabs,
  type ItemTabsProps,
  LevelPicker,
  MailField,
  NameForm,
  OfflineNote,
  type PaletteEntry,
  type PaletteSources,
  PhoneBar,
  type PhoneBarProps,
  PlaceButton,
  Presence,
  paletteList,
  ShareDialog,
  type ShareDialogProps,
  Sidebar,
  type SidebarProps,
  SignedOutNote,
  SilentNote,
  StartScreen,
  SyncStatus,
  type SyncStatusProps,
  TemplateTiles,
} from "../src";
import { readMarkdown, withoutCites } from "../src/lib/markdown";
import { show } from "./show";

const page = { type: "page" } as const;
const todo = { id: "todo", name: "To do", group: "unstarted", color: "grey" } as const;
const doing = { id: "doing", name: "In progress", group: "started", color: "marigold" } as const;
const rightClick = (el: Element) => fireEvent.contextMenu(el);

describe("Sidebar", () => {
  const row = (id: string, name: string, more: object = {}) =>
    ({ kind: "item", id, name, href: `#${id}`, item: page, ...more }) as const;
  const projects: SidebarProps["projects"] = [
    {
      kind: "project",
      id: "ordering",
      name: "Ordering app",
      href: "#ordering",
      icon: "🛵",
      rows: [
        {
          kind: "folder",
          id: "arch",
          name: "Architecture",
          href: "#arch",
          rows: [row("cache", "Caching"), row("retry", "Retries")],
        },
        { kind: "folder", id: "ops", name: "Operations", href: "#ops", rows: [] },
      ],
    },
  ];
  const calls = () => ({ onPick: vi.fn(), onGo: vi.fn(), onRename: vi.fn(), onAddPage: vi.fn() });
  function Tree({ on, ...more }: { on: ReturnType<typeof calls> } & Partial<SidebarProps>) {
    const [open, setOpen] = useState(() => new Set(["ordering", "arch"]));
    const [picked, setPicked] = useState<string[]>([]);
    const [renaming, setRenaming] = useState<string>();
    return (
      <Sidebar
        projects={projects}
        loose={[row("card", "Debit card")]}
        open={open}
        onOpenChange={(id, wide) =>
          setOpen((was) => new Set(wide ? [...was, id] : [...was].filter((o) => o !== id)))
        }
        current="cache"
        picked={picked}
        renaming={renaming}
        onRenaming={setRenaming}
        menu={(ids) => <DropdownMenuItem>{`Menu for ${ids.join(" and ") || "nothing"}`}</DropdownMenuItem>}
        {...on}
        onPick={(ids) => {
          on.onPick(ids);
          setPicked(ids);
        }}
        {...more}
      />
    );
  }
  const setup = (more?: Partial<SidebarProps>) => {
    const on = calls();
    return { on, ...show(<Tree on={on} {...more} />) };
  };
  const link = (name: string) => screen.getByRole("link", { name: new RegExp(`^${name}`) });

  it("goes from row to row with the arrows, and opens and closes a branch", async () => {
    const { user } = setup();
    expect(link("Caching").getAttribute("aria-current")).toBe("page");
    link("Ordering app").focus();
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(link("Architecture"));
    await user.keyboard("{ArrowLeft}");
    expect(screen.queryByRole("link", { name: "Caching" })).toBeNull();
    await user.keyboard("{ArrowRight}");
    link("Caching");
    await user.click(screen.getByRole("button", { name: "Open Operations" }));
    screen.getByText("Empty");
    screen.getByRole("button", { name: "Close Operations", expanded: true });
  });
  it("goes to a row with a press", async () => {
    const { user, on } = setup();
    link("Retries").focus();
    await user.keyboard("{Enter}");
    expect(on.onGo).toHaveBeenCalledWith(expect.objectContaining({ id: "retry" }));
  });
  it("picks one more with Command, a range with Shift, and by the keyboard", async () => {
    const { user, on } = setup();
    fireEvent.click(link("Caching"), { metaKey: true });
    expect(on.onPick).toHaveBeenLastCalledWith(["cache"]);
    fireEvent.click(link("Operations"), { shiftKey: true });
    expect(on.onPick).toHaveBeenLastCalledWith(["cache", "retry", "ops"]);
    expect(link("Retries").textContent).toContain("Picked");
    link("Retries").focus();
    await user.keyboard(" ");
    expect(on.onPick).toHaveBeenLastCalledWith(["cache", "ops"]);
    await user.keyboard("{Escape}");
    expect(on.onPick).toHaveBeenLastCalledWith([]);
    // A project can't be picked.
    on.onPick.mockClear();
    link("Ordering app").focus();
    await user.keyboard(" ");
    expect(on.onPick).not.toHaveBeenCalled();
  });
  it("renames where the name stands", async () => {
    const { user, on } = setup();
    link("Retries").focus();
    await user.keyboard("{F2}");
    const field = screen.getByRole("textbox", { name: "Name" });
    await waitFor(() => expect(document.activeElement).toBe(field));
    await user.keyboard("Payment retries{Enter}");
    expect(on.onRename).toHaveBeenCalledWith("retry", "Payment retries");
    await waitFor(() => expect(document.activeElement).toBe(link("Retries")));
    on.onRename.mockClear();
    await user.dblClick(link("Retries"));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox")));
    await user.keyboard("Something else{Escape}");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(on.onRename).not.toHaveBeenCalled();
  });
  it("has a menu for one row, for all that are picked, and for the ground", async () => {
    const { user } = setup();
    rightClick(link("Caching"));
    await screen.findByRole("menuitem", { name: "Menu for cache" });
    await user.keyboard("{Escape}");
    fireEvent.click(link("Caching"), { metaKey: true });
    fireEvent.click(link("Retries"), { metaKey: true });
    rightClick(link("Retries"));
    await screen.findByRole("menuitem", { name: "Menu for cache and retry" });
    await user.keyboard("{Escape}");
    rightClick(screen.getByRole("heading", { name: "Projects" }));
    await screen.findByRole("menuitem", { name: "Menu for nothing" });
  });
  it("adds a page inside a page", async () => {
    const { user, on } = setup();
    await user.click(screen.getByRole("button", { name: "New page inside Caching" }));
    expect(on.onAddPage).toHaveBeenCalledWith(expect.objectContaining({ id: "cache" }));
  });

  describe("carrying", () => {
    const area = (more: Partial<CarryAreaProps> = {}) => {
      const onDrop = vi.fn();
      const on = calls();
      show(
        <CarryArea
          hint="Drop on a folder"
          show={(id) => ({ name: id })}
          may={(_, key, zone) => (key.startsWith("folder:") && zone === "into" ? `Move to ${key}` : null)}
          onDrop={onDrop}
          {...more}
        >
          <Tree on={on} />
        </CarryArea>,
      );
      const target = link("Operations").closest("[data-drop]") as HTMLElement;
      target.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 28 }) as DOMRect;
      document.elementFromPoint = () => target;
      return { onDrop, on };
    };
    const press = { button: 0, clientX: 10, clientY: 60, pointerType: "mouse" };
    it("takes a row to a folder and says what a drop would do", () => {
      const { onDrop, on } = area();
      fireEvent.pointerDown(link("Retries"), press);
      act(() => void fireEvent.pointerMove(window, { clientX: 20, clientY: 14 }));
      expect(screen.getByText("Move to folder:ops").getAttribute("role")).toBe("status");
      act(() => void fireEvent.pointerUp(window));
      expect(onDrop).toHaveBeenCalledWith(
        ["retry"],
        expect.objectContaining({ key: "folder:ops", zone: "into" }),
      );
      // The press that ended it isn't a click on the row.
      fireEvent.click(link("Retries"));
      expect(on.onGo).not.toHaveBeenCalled();
    });
    it("puts everything back with Escape", async () => {
      const { onDrop } = area();
      fireEvent.pointerDown(link("Retries"), press);
      act(() => void fireEvent.pointerMove(window, { clientX: 20, clientY: 14 }));
      act(() => void fireEvent.keyDown(window, { key: "Escape" }));
      act(() => void fireEvent.pointerUp(window));
      expect(screen.queryByText("Move to folder:ops")).toBeNull();
      expect(onDrop).not.toHaveBeenCalled();
    });
    it("stays put under a small move, and says when nothing takes it", () => {
      const { onDrop } = area({ may: () => null });
      fireEvent.pointerDown(link("Retries"), press);
      act(() => void fireEvent.pointerMove(window, { clientX: 12, clientY: 61 }));
      expect(screen.queryByText("Drop on a folder")).toBeNull();
      act(() => void fireEvent.pointerMove(window, { clientX: 40, clientY: 61 }));
      screen.getByText("Drop on a folder");
      act(() => void fireEvent.pointerUp(window));
      // A browser sends a click after it, which counts for nothing.
      fireEvent.click(document.body);
      expect(onDrop).not.toHaveBeenCalled();
    });
  });
});

describe("ItemTabs", () => {
  const six = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id, name: `Page ${id}`, item: page }));
  const setup = (more: Partial<ItemTabsProps> = {}) => {
    const on = { onOpen: vi.fn(), onClose: vi.fn(), onAside: vi.fn(), onMove: vi.fn() };
    return { on, ...show(<ItemTabs tabs={six} current="b" {...on} {...more} />) };
  };
  const tab = (name: string) => screen.getByRole("tab", { name });
  it("is one stop for Tab, and the arrows open the tab beside it", async () => {
    const { user, on } = setup();
    await user.tab();
    expect(document.activeElement).toBe(tab("Page b"));
    await user.keyboard("{ArrowRight}");
    expect(on.onOpen).toHaveBeenLastCalledWith("c");
    await user.keyboard("{End}");
    expect(on.onOpen).toHaveBeenLastCalledWith("f");
  });
  it("closes with Delete, a middle click and the menu", async () => {
    const { user, on } = setup();
    tab("Page b").focus();
    await user.keyboard("{Delete}");
    expect(on.onClose).toHaveBeenLastCalledWith(["b"]);
    fireEvent(tab("Page c"), new MouseEvent("auxclick", { bubbles: true, button: 1 }));
    expect(on.onClose).toHaveBeenLastCalledWith(["c"]);
    rightClick(tab("Page d"));
    await user.click(await screen.findByRole("menuitem", { name: "Close to the right" }));
    expect(on.onClose).toHaveBeenLastCalledWith(["e", "f"]);
    rightClick(tab("Page d"));
    await user.click(await screen.findByRole("menuitem", { name: "Close the others" }));
    expect(on.onClose).toHaveBeenLastCalledWith(["a", "b", "c", "e", "f"]);
  });
  it("moves a tab with the keys", async () => {
    const { user, on } = setup();
    tab("Page b").focus();
    await user.keyboard("{Control>}{Shift>}{PageDown}{/Shift}{/Control}");
    expect(on.onMove).toHaveBeenCalledWith("b", "after", "c");
    await user.keyboard("{Control>}{Shift>}{PageUp}{/Shift}{/Control}");
    expect(on.onMove).toHaveBeenLastCalledWith("b", "before", "a");
  });
  it("lists them all once there are more than five", async () => {
    const { user, on } = setup();
    await user.click(screen.getByRole("button", { name: "All 6 open items" }));
    await user.click(await screen.findByRole("menuitem", { name: "Page f" }));
    expect(on.onOpen).toHaveBeenCalledWith("f");
  });
  it("says when an item is in the trash", () => {
    setup({ tabs: [{ id: "a", name: "Old plan", item: page, trashed: true }] });
    tab("Old plan, in the trash");
    expect(screen.queryByRole("button", { name: /open items/ })).toBeNull();
  });
});

describe("PhoneBar", () => {
  const place = (id: string, name: string, icon: typeof House) => ({ id, name, icon, href: `#${id}` });
  const setup = (more: Partial<PhoneBarProps> = {}) => {
    const on = { onGo: vi.fn(), onAsk: vi.fn(), onSearch: vi.fn() };
    const view = show(
      <PhoneBar
        platform="ios"
        workspace="Tiffin"
        workspaceMenu={<DropdownMenuItem>Another one</DropdownMenuItem>}
        places={[
          place("home", "Home", House),
          { ...place("inbox", "Inbox", Inbox), unread: 3 },
          place("issues", "Issues", SquareCheckBig),
          place("library", "Library", Library),
        ]}
        more={[place("notes", "Notes", FileText)]}
        current="issues"
        create={<DropdownMenuItem>New page</DropdownMenuItem>}
        drawer={<p>The tree</p>}
        {...on}
        {...more}
      >
        The page
      </PhoneBar>,
    );
    return { on, ...view };
  };
  it("goes to a place, and says where you are and what is new", async () => {
    const { user, on } = setup();
    const main = within(screen.getByRole("navigation", { name: "Main" }));
    expect(main.getByRole("link", { name: "Issues" }).getAttribute("aria-current")).toBe("page");
    await user.click(main.getByRole("link", { name: /Inbox.*3 unread/ }));
    expect(on.onGo).toHaveBeenCalledWith(expect.objectContaining({ id: "inbox" }));
    await user.click(screen.getByRole("button", { name: "Ask AI" }));
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(on.onAsk).toHaveBeenCalledOnce();
    expect(on.onSearch).toHaveBeenCalledOnce();
  });
  it("keeps the rest in a drawer, which closes once a place is chosen", async () => {
    const { user, on } = setup();
    await user.click(screen.getByRole("button", { name: "Projects and more" }));
    const drawer = within(await screen.findByRole("dialog", { name: "Projects and more" }));
    drawer.getByText("The tree");
    await user.click(drawer.getByRole("link", { name: "Notes" }));
    expect(on.onGo).toHaveBeenCalledWith(expect.objectContaining({ id: "notes" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
  it("has Create in the bar, and on Android over the page", async () => {
    const ios = setup();
    const create = () => screen.getByRole("button", { name: "Create" });
    expect(create().closest("nav")).not.toBeNull();
    await ios.user.click(create());
    await screen.findByRole("menuitem", { name: "New page" });
    ios.unmount();
    const android = setup({ platform: "android" });
    expect(create().closest("main")).not.toBeNull();
    android.unmount();
    setup({ platform: "android", hideCreate: true });
    expect(screen.queryByRole("button", { name: "Create" })).toBeNull();
  });
  it("leaves out what somebody can't use, and tells about a missing connection", async () => {
    const { user } = setup({
      create: undefined,
      onAsk: undefined,
      offline: { why: "Offline", note: "Everything is here" },
    });
    expect(screen.queryByRole("button", { name: "Create" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ask AI" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Offline. What still works" }));
    await screen.findByText("Everything is here");
  });
});

describe("CommandPalette", () => {
  const entry = (id: string, group: string, label: string, words?: string): PaletteEntry => ({
    id,
    group,
    label,
    words,
  });
  const from: PaletteSources = {
    recent: [entry("caching", "Recent", "Caching decision")],
    ask: entry("ask", "Ask AI", "Ask about this"),
    commands: [entry("new", "Create", "New page"), entry("dark", "Look", "Dark mode", "theme")],
    found: [entry("theme-song", "Items", "Song list")],
    askThis: entry("ask-this", "Ask AI", "Ask it"),
    make: entry("make", "Create", "New page called that"),
  };
  const ids = (typed: string, more: Partial<PaletteSources> = {}) =>
    paletteList(typed, { ...from, ...more }).map((e) => e.id);
  it("puts its entries in order", () => {
    expect(ids("")).toEqual(["caching", "ask", "new", "dark"]);
    expect(ids("theme")).toEqual(["theme-song", "dark", "ask-this", "make"]);
    expect(ids("dark")).toEqual(["dark", "theme-song", "ask-this", "make"]);
    expect(ids("dark", { found: [entry("x", "Items", "Dark roast")] })[0]).toBe("x");
    expect(ids("> theme")).toEqual(["dark"]);
    expect(ids("what is slow?")[0]).toBe("ask-this");
  });
  const setup = () => {
    const onRun = vi.fn();
    const onOpenChange = vi.fn();
    const list = (typed: string) => paletteList(typed, { ...from, found: [] });
    const view = show(<CommandPalette open onOpenChange={onOpenChange} list={list} onRun={onRun} />);
    return { onRun, onOpenChange, field: screen.getByRole("combobox"), ...view };
  };
  it("moves with the arrows, stops at the ends and runs with Enter", async () => {
    const { user, onRun, onOpenChange, field } = setup();
    const now = () => document.getElementById(field.getAttribute("aria-activedescendant") ?? "")?.textContent;
    await user.click(field);
    await user.keyboard("{ArrowUp}");
    expect(now()).toBe("Caching decision");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(now()).toBe("New page");
    screen.getByRole("option", { name: "New page", selected: true });
    screen.getByRole("group", { name: "Create" });
    await user.keyboard("{Enter}");
    expect(onRun).toHaveBeenCalledWith(expect.objectContaining({ id: "new" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
  it("says when no command fits", async () => {
    const { user, field } = setup();
    await user.type(field, "> zebra");
    screen.getByText('No command for "zebra". Take away the ">" to search everything.');
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(field.getAttribute("aria-expanded")).toBe("false");
  });
  it("closes with Escape", async () => {
    const { user, onOpenChange, field } = setup();
    await user.click(field);
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe("HomeCard", () => {
  const names = { a: "Week", b: "Due next", c: "Projects" } as Record<string, string>;
  const onSize = vi.fn();
  const onRemove = vi.fn();
  const onArrange = vi.fn();
  function Home({ arranging }: { arranging: boolean }) {
    const [order, setOrder] = useState(["a", "b", "c"]);
    return (
      <HomeCards
        cards={order.map((id) => ({ id, name: names[id] ?? "" }))}
        arranging={arranging}
        onOrder={setOrder}
        draw={(id, move) => (
          <HomeCard
            key={id}
            id={id}
            {...move}
            name={names[id] ?? ""}
            icon={House}
            like="page"
            size="s"
            onSize={onSize}
            onRemove={onRemove}
            onArrange={onArrange}
            arranging={arranging}
          >
            <button type="button">Inside {names[id]}</button>
          </HomeCard>
        )}
      />
    );
  }
  const order = () => screen.getAllByRole("region").map((card) => card.getAttribute("aria-label"));
  it("moves with the keys, says its place and goes back with Escape", async () => {
    const { user } = show(<Home arranging />);
    screen.getByRole("button", { name: "Move Week" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(order()).toEqual(["Due next", "Week", "Projects"]);
    expect(screen.getByRole("status").textContent).toBe("Week, 2 of 3");
    await user.keyboard("{End}");
    expect(order()).toEqual(["Due next", "Projects", "Week"]);
    await user.keyboard("{Escape}");
    expect(order()).toEqual(["Week", "Due next", "Projects"]);
    expect(screen.getByRole("status").textContent).toBe("Put back. Week, 1 of 3");
  });
  it("is dragged by any part of it, and Escape puts it back", () => {
    show(<Home arranging />);
    const card = (name: string) => screen.getByRole("region", { name });
    for (const [at, name] of ["Week", "Due next", "Projects"].entries())
      card(name).getBoundingClientRect = () =>
        ({ left: at * 100, right: at * 100 + 90, top: 0, bottom: 90 }) as DOMRect;
    const lift = () => {
      const ground = card("Week").querySelector(".cursor-grab") as HTMLElement;
      fireEvent.pointerDown(ground, { button: 0, clientX: 20, clientY: 60 });
      act(() => void fireEvent.pointerMove(window, { clientX: 250, clientY: 60 }));
    };
    lift();
    expect(order()).toEqual(["Due next", "Projects", "Week"]);
    act(() => void fireEvent.keyDown(window, { key: "Escape" }));
    expect(order()).toEqual(["Week", "Due next", "Projects"]);
    lift();
    act(() => void fireEvent.pointerUp(window));
    // A browser sends a click after it, which counts for nothing.
    fireEvent.click(card("Week"));
    expect(order()).toEqual(["Due next", "Projects", "Week"]);
  });
  it("changes its size and is taken away", async () => {
    const { user } = show(<Home arranging />);
    const week = within(screen.getByRole("region", { name: "Week" }));
    expect(week.getByRole("button", { name: "S: Small" }).getAttribute("aria-pressed")).toBe("true");
    await user.click(week.getByRole("button", { name: "XL: Full width" }));
    expect(onSize).toHaveBeenCalledWith("xl");
    await user.click(week.getByRole("button", { name: "Remove Week" }));
    expect(onRemove).toHaveBeenCalledOnce();
  });
  it("has the same in its menu", async () => {
    const { user } = show(<Home arranging={false} />);
    screen.getByRole("button", { name: "Inside Week" });
    rightClick(screen.getByRole("heading", { name: "Week" }));
    await user.click(await screen.findByRole("menuitem", { name: "Arrange cards" }));
    expect(onArrange).toHaveBeenCalledOnce();
  });
  it("keeps what is written on a sticky note", async () => {
    const onChange = vi.fn();
    const { user } = show(<CardNote value="" onChange={onChange} />);
    await user.type(screen.getByRole("textbox", { name: "Sticky note" }), "x");
    expect(onChange).toHaveBeenCalledWith("x");
  });
});

describe("CreateTiles", () => {
  const setup = (more: Partial<CreateTilesProps> = {}) => {
    const onPick = vi.fn();
    const onTemplates = vi.fn();
    const list = [
      { id: "blank", name: "Blank", hint: "Empty" },
      { id: "budget", name: "Budget", hint: "Planned, spent" },
    ];
    const view = show(
      <CreateTiles
        panel={() => <TemplateTiles list={list} onPick={onPick} />}
        onTemplates={onTemplates}
        {...more}
      />,
    );
    return { onPick, onTemplates, ...view };
  };
  it("opens a panel with the empty one in focus, and closes it with a second press or Escape", async () => {
    const { user, onPick } = setup();
    const table = screen.getByRole("button", { name: "Table", expanded: false });
    await user.click(table);
    screen.getByRole("region", { name: "New table" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Blank/ }));
    await user.keyboard("{Enter}");
    expect(onPick).toHaveBeenCalledWith("blank");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("region", { name: "New table" })).toBeNull());
    expect(document.activeElement).toBe(table);
    await user.click(table);
    await user.click(table);
    await waitFor(() => expect(screen.queryByRole("region", { name: "New table" })).toBeNull());
  });
  it("has twelve places and the templates", async () => {
    const { user, onTemplates } = setup();
    expect(screen.getAllByRole("button")).toHaveLength(13);
    await user.click(screen.getByRole("button", { name: /^Templates/ }));
    expect(onTemplates).toHaveBeenCalledOnce();
  });
  it("asks a project only for its name, and says where a thing goes", async () => {
    const onDone = vi.fn();
    const onChange = vi.fn();
    const { user } = show(
      <NameForm hint="Name the project" button="Create project" onDone={onDone}>
        <PlaceButton places={[{ id: "x", name: "Kitchen", mark: null }]} value="x" onChange={onChange} />
      </NameForm>,
    );
    await user.type(screen.getByRole("textbox", { name: "Name" }), " Autumn {Enter}");
    expect(onDone).toHaveBeenCalledWith("Autumn");
    await user.click(screen.getByRole("button", { name: "Where it goes: Kitchen" }));
    await user.click(await screen.findByRole("menuitem", { name: "No project" }));
    expect(onChange).toHaveBeenCalledWith(undefined);
  });
});

describe("ItemCard and ItemRow", () => {
  const common = {
    id: "x",
    name: "Caching",
    item: page,
    when: "2 h ago",
    menu: <DropdownMenuItem>Rename</DropdownMenuItem>,
  };
  const picture = { of: "page", bits: [{ kind: "text", text: "Small words" }] } as const;
  it("opens with a press and hides its picture from a screen reader", async () => {
    const onOpen = vi.fn();
    const { user } = show(<ItemCard {...common} picture={picture} onOpen={onOpen} />);
    const main = screen.getByRole("button", { name: /^Caching ?Page, 2 h ago$/ });
    main.focus();
    await user.keyboard("{Enter}");
    expect(onOpen).toHaveBeenCalledOnce();
    expect(screen.getByText("Small words").closest("[aria-hidden]")).not.toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Options for Caching" }));
  });
  it("has its menu behind the dots and on a right click", async () => {
    const { user } = show(<ItemCard {...common} picture={picture} onOpen={() => {}} />);
    await user.click(screen.getByRole("button", { name: "Options for Caching" }));
    await screen.findByRole("menuitem", { name: "Rename" });
    await user.keyboard("{Escape}");
    rightClick(screen.getByText("Caching"));
    await screen.findByRole("menuitem", { name: "Rename" });
  });
  it("is named where it stands", async () => {
    const onRename = vi.fn();
    const { user } = show(
      <ul>
        <ItemRow {...common} onOpen={() => {}} renaming onRename={onRename} />
      </ul>,
    );
    const field = screen.getByRole("textbox", { name: "Name" });
    await waitFor(() => expect(document.activeElement).toBe(field));
    await user.keyboard("Cache rules{Enter}");
    expect(onRename).toHaveBeenCalledWith("Cache rules");
  });
  it("shows a row's kind, time, sub-pages and that it is picked", () => {
    show(
      <ul>
        <ItemRow {...common} onOpen={() => {}} pages={2} picked />
      </ul>,
    );
    screen.getByRole("button", { name: /Caching.*2 sub-pages/, pressed: true });
    screen.getByText("Page");
    screen.getByText("2 h ago");
  });
});

describe("StartScreen", () => {
  it("shows its words and keeps the picture to itself", () => {
    show(
      <StartScreen art={<p>Hills</p>} back={<button type="button">Back</button>}>
        <h1>Welcome</h1>
      </StartScreen>,
    );
    screen.getByRole("heading", { name: "Welcome" });
    screen.getByRole("button", { name: "Back" });
    expect(screen.getByText("Hills").closest("[aria-hidden]")).not.toBeNull();
  });
});

describe("MailField", () => {
  function Field({ onChange }: { onChange: (all: string[]) => void }) {
    const [value, setValue] = useState<string[]>([]);
    return (
      <MailField
        value={value}
        onChange={(all) => {
          onChange(all);
          setValue(all);
        }}
        label="Email addresses"
        taken={(mail) => (mail === "ravi@example.com" ? "Ravi is already here" : undefined)}
      />
    );
  }
  it("takes addresses by key and by paste, and gives the last one back", async () => {
    const onChange = vi.fn();
    const { user } = show(<Field onChange={onChange} />);
    const field = screen.getByRole("textbox", { name: "Email addresses" });
    await user.type(field, "Asha@Example.com,");
    expect(onChange).toHaveBeenLastCalledWith(["asha@example.com"]);
    await user.click(field);
    await user.paste("devi@example.com; arun@example.com ");
    expect(onChange.mock.lastCall?.[0]).toEqual(["asha@example.com", "devi@example.com", "arun@example.com"]);
    await user.click(screen.getByRole("button", { name: "Take out devi@example.com" }));
    expect(onChange).toHaveBeenLastCalledWith(["asha@example.com", "arun@example.com"]);
  });
  it("says what is wrong with an address", async () => {
    const { user } = show(<Field onChange={() => {}} />);
    await user.type(screen.getByRole("textbox"), "nonsense{Enter}");
    await screen.findByText("nonsense isn't an address.");
  });
});

describe("OfflineNote", () => {
  const waiting = [
    { id: "a", type: "page", name: "Caching", when: "2 minutes ago" },
    { id: "b", type: "secret", name: "Bank PIN", when: "1 h ago" },
  ] as const;
  it("says what waits, and never the name of a secret", () => {
    show(<OfflineNote here="this Mac" waiting={waiting} synced />);
    screen.getByText("2 changes wait on this Mac");
    screen.getByText("Something in the vault");
    expect(screen.queryByText("Bank PIN")).toBeNull();
  });
  it("tells a silent server from a sign-out, and has a way on for each", async () => {
    const onRetry = vi.fn();
    const onSignIn = vi.fn();
    const base = { server: "tiffin.example", here: "this Mac", workspace: "Tiffin", waiting: 1 };
    const { user } = show(
      <>
        <SilentNote {...base} since="09:12" keeper="Ravi" onRetry={onRetry} />
        <SignedOutNote {...base} why="password" onSignIn={onSignIn} />
      </>,
    );
    screen.getByText("tiffin.example doesn't answer");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await user.click(screen.getByRole("button", { name: "Sign in again" }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onSignIn).toHaveBeenCalledOnce();
  });
});

describe("Presence", () => {
  const people = [
    { id: "ravi", name: "Ravi Menon", first: "Ravi", tone: "blue" },
    { id: "meera", name: "Meera Iyer", first: "Meera", tone: "violet" },
  ] as const;
  it("follows somebody and stops again", async () => {
    const onFollow = vi.fn();
    const { user } = show(
      <Presence people={people} live writing="ravi" follow="meera" onFollow={onFollow} />,
    );
    screen.getByText(/Ravi is writing/);
    await user.click(screen.getByRole("button", { name: "Follow Ravi", pressed: false }));
    expect(onFollow).toHaveBeenLastCalledWith("ravi");
    await user.click(screen.getByRole("button", { name: "Follow Meera", pressed: true }));
    expect(onFollow).toHaveBeenLastCalledWith(undefined);
  });
  it("has nothing to press while nobody is here", () => {
    show(<Presence people={people} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
  it("shows a frame around the page of who is followed", async () => {
    const onStop = vi.fn();
    const { user } = show(<Following person={people[0]} onStop={onStop} />);
    screen.getByText("Following Ravi");
    await user.click(screen.getByRole("button"));
    expect(onStop).toHaveBeenCalledOnce();
  });
});

describe("SyncStatus", () => {
  const setup = (more: Partial<SyncStatusProps> = {}) => {
    const on = { onOpen: vi.fn(), onSync: vi.fn(), onPause: vi.fn(), onFix: vi.fn(), onTakeAway: vi.fn() };
    const view = show(
      <SyncStatus
        state="ok"
        here="this Mac"
        place="Google Drive"
        last="Last synced 2 minutes ago"
        devices={[
          { id: "mac", name: "Asha's Mac", kind: "laptop" },
          { id: "phone", name: "Asha's phone", kind: "phone", seen: "2 hours ago" },
        ]}
        {...on}
        {...more}
      />,
    );
    return { on, ...view };
  };
  it("syncs, pauses and carries on", async () => {
    const { user, on, unmount } = setup();
    screen.getByText("Everything is in step");
    await user.click(screen.getByRole("button", { name: "Sync now" }));
    expect(on.onSync).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(on.onPause).toHaveBeenCalledWith(true);
    unmount();
    const paused = setup({ state: "paused" });
    await paused.user.click(screen.getByRole("button", { name: "Carry on" }));
    expect(paused.on.onPause).toHaveBeenCalledWith(false);
  });
  it("offers the one thing that helps when it is stuck", async () => {
    const { user, on } = setup({ state: "signin" });
    screen.getByText("Google Drive wants you to sign in again");
    await user.click(screen.getByRole("button", { name: "Sign in again" }));
    expect(on.onFix).toHaveBeenCalledOnce();
  });
  it("takes a key only when it fits", async () => {
    const onUse = vi.fn(() => false);
    const { user } = show(<EnterSyncKey open onOpenChange={() => {}} onUse={onUse} />);
    const field = await screen.findByRole("textbox", { name: "Sync key" });
    await user.type(field, "ABCD-EFGH");
    await user.keyboard("{Enter}");
    const use = screen.getByRole("button", { name: "Use this key" });
    if (!onUse.mock.calls.length && !(use as HTMLButtonElement).disabled) await user.click(use);
    if (onUse.mock.calls.length) await screen.findByText(/That isn't the sync key/);
    else expect((use as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("ShareDialog", () => {
  const setup = (more: Partial<ShareDialogProps> = {}) => {
    const on = {
      onOpenChange: vi.fn(),
      onWide: vi.fn(),
      onTeamCan: vi.fn(),
      onLevel: vi.fn(),
      onRemove: vi.fn(),
      onAdd: vi.fn(),
      onInvite: vi.fn(),
      onLink: vi.fn(),
      onCopy: vi.fn(),
    };
    const view = show(
      <ShareDialog
        open
        kind="item"
        name="Caching decision"
        inside={{ kind: "project", name: "Ordering app" }}
        workspace="Tiffin"
        members={5}
        wide="same"
        teamCan="edit"
        people={[
          { id: "asha", name: "Asha Kumar", can: "edit", why: "owner", me: true },
          { id: "ravi", name: "Ravi Menon", can: "comment", why: "picked" },
        ]}
        colleagues={[{ id: "nila", name: "Nila Selvam", email: "nila@tiffin.example" }]}
        {...on}
        {...more}
      />,
    );
    return { on, ...view };
  };
  it("adds somebody by name, and invites a new address as a guest", async () => {
    const { user, on } = setup();
    const field = await screen.findByPlaceholderText("Add somebody by name or email");
    await user.type(field, "nil");
    await screen.findByText("Nila Selvam");
    await user.keyboard("{Enter}");
    expect(on.onAdd).toHaveBeenCalledWith("nila");
    await user.clear(field);
    await user.type(field, "devi@example.com");
    await screen.findByText("Invite devi@example.com as a guest");
    await user.keyboard("{Enter}");
    expect(on.onInvite).toHaveBeenCalledWith("devi@example.com");
  });
  it("changes who can open it, and turns the link on", async () => {
    const { user, on } = setup();
    await user.click(await screen.findByRole("radio", { name: /Everybody in Tiffin/ }));
    expect(on.onWide).toHaveBeenCalledWith("team");
    await user.click(screen.getByRole("switch", { name: /A link for anyone/ }));
    expect(on.onLink).toHaveBeenCalledWith(true);
  });
  it("gives a level, and takes somebody away", async () => {
    const onChange = vi.fn();
    const onRemove = vi.fn();
    const { user } = show(<LevelPicker value="read" onChange={onChange} onRemove={onRemove} label="Ravi" />);
    await user.click(screen.getByRole("button", { name: /Ravi/ }));
    await screen.findByRole("menuitem", { name: /, now$/ });
    await user.click(screen.getByRole("menuitem", { name: "Can edit" }));
    expect(onChange).toHaveBeenCalledWith("edit");
    await user.click(screen.getByRole("button", { name: /Ravi/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Take away" }));
    expect(onRemove).toHaveBeenCalledOnce();
  });
});

describe("AiAnswer", () => {
  const sources = [{ id: "caching", name: "Caching decision", item: page }, null];
  it("opens what a number points to, and copies without the numbers", async () => {
    const on = { onOpen: vi.fn(), onCopy: vi.fn(), onRate: vi.fn(), onRetry: vi.fn() };
    const { user } = show(<AiAnswer text="Checkout skips the cache [1]." sources={sources} last {...on} />);
    await user.click(screen.getAllByRole("button", { name: /Source 1: Caching decision/ })[0] as HTMLElement);
    expect(on.onOpen).toHaveBeenCalledWith("caching");
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(on.onCopy).toHaveBeenCalledWith("Checkout skips the cache.");
    await user.click(screen.getByRole("button", { name: "Good answer" }));
    expect(on.onRate).toHaveBeenCalledWith(1);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(on.onRetry).toHaveBeenCalledOnce();
  });
  it("shows the question, and why there is no answer", async () => {
    const onSettings = vi.fn();
    const { user } = show(
      <>
        <AiQuestion text="Why is it slow?" about={["Caching decision"]} />
        <AiTrouble kind="key" note="Enter it again." onSettings={onSettings} />
      </>,
    );
    screen.getByText("Why is it slow?");
    screen.getByText("The key isn't accepted any more");
    await user.click(screen.getByRole("button", { name: "Settings" }));
    expect(onSettings).toHaveBeenCalledOnce();
  });
  it("reads Markdown, and never as HTML", () => {
    expect(readMarkdown("# One\n\n- a\n- b").map((block) => block.kind)).toHaveLength(2);
    expect(withoutCites("Fast [1][2].")).toBe("Fast.");
    show(<AiAnswer text={"<img src=x> **bold**"} onOpen={() => {}} />);
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByText("bold").tagName).toBe("STRONG");
  });
});

describe("AskBox", () => {
  const setup = (more: Partial<AskBoxProps> = {}) => {
    const on = { onAsk: vi.fn(), onLeaveOut: vi.fn(), onStop: vi.fn(), onClose: vi.fn() };
    function Box() {
      const [value, setValue] = useState("");
      return (
        <AskBox
          value={value}
          onChange={setValue}
          model="Automatic"
          chips={[{ id: "caching", name: "Caching decision", item: page }]}
          {...on}
          {...more}
        />
      );
    }
    return { on, ...show(<Box />) };
  };
  it("asks with Enter, and Shift and Enter makes a new line", async () => {
    const { user, on } = setup();
    const box = screen.getByRole("textbox");
    await user.type(box, " Why{Shift>}{Enter}{/Shift}slow? ");
    expect(on.onAsk).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(on.onAsk).toHaveBeenCalledWith("Why\nslow?");
  });
  it("asks nothing when it is empty, closes with Escape and leaves things out", async () => {
    const { user, on } = setup();
    await user.click(screen.getByRole("textbox"));
    await user.keyboard("{Enter}");
    expect(on.onAsk).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(on.onClose).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Leave out Caching decision" }));
    expect(on.onLeaveOut).toHaveBeenCalledWith("caching");
  });
  it("can be stopped while an answer comes", async () => {
    const { user, on } = setup({ busy: true });
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(on.onStop).toHaveBeenCalledOnce();
  });
});

describe("ChangeCard", () => {
  const issues: ChangeCardProps["change"] = {
    kind: "issue",
    place: "Ordering app",
    starts: todo,
    list: [
      { id: "1", title: "Clear the cache", priority: 2, keep: true },
      { id: "2", title: "Graph the hit rate", priority: 3, keep: true },
    ],
  };
  const setup = (more: Partial<ChangeCardProps> = {}) => {
    const on = { onDo: vi.fn(), onRefuse: vi.fn(), onChange: vi.fn(), onUndo: vi.fn() };
    return { on, ...show(<ChangeCard change={issues} state="ask" {...on} {...more} />) };
  };
  it("asks first, and a line can be left out", async () => {
    const { user, on } = setup();
    await user.click(screen.getByRole("checkbox", { name: /Graph the hit rate/ }));
    const changed = on.onChange.mock.calls[0]?.[0];
    expect(changed.list.map((issue: { keep: boolean }) => issue.keep)).toEqual([true, false]);
    await user.click(screen.getByRole("button", { name: "Make 2 issues" }));
    expect(on.onDo).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "No" }));
    expect(on.onRefuse).toHaveBeenCalledOnce();
  });
  it("can be undone once it has happened", async () => {
    const { user, on } = setup({
      state: "done",
      change: { kind: "status", name: "Retry payments", from: { state: todo }, to: { state: doing } },
    });
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(on.onUndo).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Move it" })).toBeNull();
  });
});
