import { act, createEvent, fireEvent, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type BlockChoice,
  BlockMenu,
  CanvasBoard,
  type CanvasBoardProps,
  CanvasComment,
  CanvasComments,
  type CanvasLine,
  type CanvasThing,
  CanvasTools,
  type CanvasToolsProps,
  FloorBar,
  FloorPlan,
  type FloorPlanData,
  FloorTools,
  FurniturePanel,
  findBlocks,
  KnowledgeGraph,
  LineBar,
  OpeningScreen,
  PageComments,
  type PageDoc,
  PageEditor,
  type PageEditorProps,
  type PageNode,
  type PageTalk,
  type SelectionActs,
  SelectionBar,
} from "../src";
import { show } from "./show";

const button = (name: string | RegExp) => screen.getByRole("button", { name });

/** A canvas that keeps what is changed in it. A browser would measure it; here its size is given. */
function Kept({ things, lines = [], ...rest }: Partial<CanvasBoardProps>) {
  const [all, setAll] = useState({ things: things ?? [], lines });
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <CanvasBoard
      label="Plan"
      picked={picked}
      onPick={setPicked}
      onChange={(id, change) =>
        setAll((was) => ({
          things: was.things.map((t) => (t.id === id ? ({ ...t, ...change } as CanvasThing) : t)),
          lines: was.lines.map((l) => (l.id === id ? { ...l, ...change } : l)),
        }))
      }
      {...rest}
      things={all.things}
      lines={all.lines}
    />
  );
}
describe("things on a canvas", () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(900);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(600);
  });
  const note: CanvasThing = {
    id: "n",
    type: "sticky",
    x: 0,
    y: 0,
    text: "Riders call twice",
    color: "yellow",
  };
  const shape = (id: string, x: number): CanvasThing => ({
    id,
    type: "shape",
    x,
    y: 0,
    shape: "rect",
    fill: "paper",
    text: id,
  });

  it("StickyNote is picked with Enter, written in with Enter again and left with Escape", async () => {
    const { user } = show(<Kept things={[note]} />);
    await user.tab();
    expect(screen.getByRole("group", { name: "Riders call twice" })).toHaveProperty(
      "ownerDocument.activeElement.dataset.thing",
      "n",
    );
    await user.keyboard("{Enter}{Enter}");
    const field = screen.getByRole("textbox", { name: "Note" });
    expect(document.activeElement).toBe(field);
    await user.clear(field);
    await user.type(field, "Ring once");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("Ring once")).toBeTruthy();
  });
  it("StickyNote says how to begin while it is empty, and who wrote it", () => {
    show(<Kept things={[{ ...note, text: "", by: "Asha Kumar", tags: ["idea"] } as CanvasThing]} />);
    expect(screen.getByText("Add a note")).toBeTruthy();
    expect(screen.getByText("Asha")).toBeTruthy();
    expect(screen.getByText("idea")).toBeTruthy();
  });
  it("CanvasShape keeps its words, and can only be looked at without onChange", async () => {
    const { user } = show(<Kept things={[shape("Payments", 0)]} onChange={undefined} />);
    await user.tab();
    await user.keyboard("{Enter}{Enter}");
    expect(screen.getByText("Payments")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
  });
  it("Connector is named by what it joins, moves an end and bends with the arrow keys", async () => {
    const onChange = vi.fn();
    const line: CanvasLine = { id: "l", from: "Order", to: "Pay", text: "pays" };
    const { user } = show(
      <CanvasBoard
        label="Plan"
        things={[shape("Order", 0), shape("Pay", 400)]}
        lines={[line]}
        picked={["l"]}
        onPick={() => {}}
        onChange={onChange}
      />,
    );
    expect(button("Line from Order to Pay")).toBeTruthy();
    act(() => button("End of the line").focus());
    await user.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith("l", { sides: ["r", "t"] });
    act(() => screen.getAllByRole("button", { name: "Bend the line" })[0]?.focus());
    await user.keyboard("{ArrowDown}");
    expect(onChange).toHaveBeenLastCalledWith("l", { bend: [0, 8] });
  });
  it("LineBar changes every picked line at once", async () => {
    const onChange = vi.fn();
    const onRemove = vi.fn();
    const { user } = show(
      <LineBar
        lines={[{}, {}]}
        onChange={onChange}
        onResize={() => {}}
        onLabel={() => {}}
        onRemove={onRemove}
      />,
    );
    expect(screen.getByRole("toolbar", { name: "2 lines" })).toBeTruthy();
    await user.click(button("Path"));
    await user.click(await screen.findByRole("menuitem", { name: "Straight" }));
    expect(onChange).toHaveBeenCalledWith({ route: "straight" });
    await user.click(button("Delete"));
    expect(onRemove).toHaveBeenCalled();
  });
  it("CanvasItem opens the item of a card, and says when it is in the trash", async () => {
    const onOpen = vi.fn();
    const item = { type: "page", title: "Payment retries" } as const;
    const { user } = show(
      <Kept
        things={[
          { id: "a", type: "item", x: 0, y: 0, item },
          { id: "b", type: "item", x: 0, y: 200, item: null },
        ]}
        onOpen={onOpen}
      />,
    );
    await user.click(button("Open Payment retries beside the canvas"));
    expect(onOpen).toHaveBeenCalledWith("a");
    expect(screen.getByText("This item is in the trash")).toBeTruthy();
  });
  it("CanvasItem moves a card of a board with Alt and an arrow key", async () => {
    const onChange = vi.fn();
    const columns = [
      { id: "todo", name: "To do", cards: [{ id: "c", text: "New photos" }] },
      { id: "doing", name: "Doing", cards: [] },
    ];
    const { user } = show(
      <Kept
        things={[{ id: "k", type: "kanban", x: 0, y: 0, title: "Board", columns }]}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole("textbox", { name: "Card" }));
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
    const [, change] = onChange.mock.lastCall as [string, { columns: typeof columns }];
    expect(change.columns.map((c) => c.cards.map((card) => card.id))).toEqual([[], ["c"]]);
  });
  it("Escape lets go of what is picked", async () => {
    const onPick = vi.fn();
    const { user } = show(<CanvasBoard label="Plan" things={[note]} picked={["n"]} onPick={onPick} />);
    await user.tab();
    await user.keyboard("{Escape}");
    expect(onPick).toHaveBeenCalledWith([]);
  });
});

describe("SelectionBar", () => {
  const acts = () =>
    Object.fromEntries(
      "patchAll resize measure look format align labels grid layered group ungroup lock order duplicate copy remove frame issues link present"
        .split(" ")
        .map((name) => [name, vi.fn()]),
    ) as unknown as SelectionActs;
  it("shows what works for everything that is picked", () => {
    const { rerender } = show(<SelectionBar picked={[{ type: "sticky", text: "a" }]} acts={acts()} />);
    expect(button(/^Paper/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Tidy into a grid" })).toBeNull();
    rerender(<SelectionBar picked={[{ type: "sticky" }, { type: "shape" }]} acts={acts()} />);
    expect(screen.queryByRole("button", { name: /^Paper/ })).toBeNull();
    expect(button("Tidy into a grid")).toBeTruthy();
    rerender(<SelectionBar picked={[]} acts={acts()} />);
    expect(screen.queryByRole("toolbar")).toBeNull();
  });
  it("steps the size and types an exact one", async () => {
    const all = acts();
    const { user } = show(<SelectionBar picked={[{ type: "text", text: "Orders", size: 28 }]} acts={all} />);
    await user.click(button("Larger text"));
    expect(all.resize).toHaveBeenLastCalledWith({ by: 1 });
    await user.click(button("Text size: 28"));
    const field = await screen.findByRole("spinbutton", { name: "Exact size" });
    await user.clear(field);
    await user.type(field, "40{Enter}");
    expect(all.resize).toHaveBeenLastCalledWith({ to: 40 });
  });
  it("only offers to unlock what is locked", async () => {
    const all = acts();
    const { user } = show(<SelectionBar picked={[{ type: "shape", locked: true }]} acts={all} />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    await user.click(button("Unlock"));
    expect(all.lock).toHaveBeenCalledWith(false);
  });
});

describe("comments on a canvas", () => {
  const messages = [
    { by: "Meera Iyer", text: "Bigger?", when: "2 h ago" },
    { by: "Ravi Menon", text: "Yes", when: "1 h ago" },
  ];
  it("CanvasComment opens at the answer, sends with Enter and closes with Escape", async () => {
    const onReply = vi.fn();
    function Pin() {
      const [open, setOpen] = useState(false);
      return <CanvasComment messages={messages} open={open} onOpen={setOpen} onReply={onReply} />;
    }
    const { user } = show(<Pin />);
    const pin = button("Comment by Meera, 2 messages");
    await user.click(pin);
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Reply" }));
    await user.keyboard("Done{Enter}");
    expect(onReply).toHaveBeenCalledWith("Done");
    await user.keyboard("{Escape}");
    expect(pin.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(pin);
  });
  it("CanvasComment only offers to delete what somebody may", () => {
    show(<CanvasComment messages={messages} open onDelete={() => {}} mayDelete={(i) => i === 1} />);
    expect(button("Delete this answer")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  });
  it("CanvasComments lists open and settled ones, and adds one about everything", async () => {
    const onAdd = vi.fn();
    const onGo = vi.fn();
    const { user } = show(
      <CanvasComments
        threads={[
          { id: "a", by: "Meera Iyer", when: "2 h ago", text: "Bigger?", where: "On Payments" },
          { id: "b", by: "Ravi Menon", when: "1 h ago", text: "Old one", settled: true, where: "On Orders" },
        ]}
        onGo={onGo}
        onClose={() => {}}
        onAdd={onAdd}
      />,
    );
    expect(screen.queryByText("Old one")).toBeNull();
    await user.click(button(/Go to the comment: Bigger/));
    expect(onGo).toHaveBeenCalledWith("a");
    await user.type(screen.getByRole("textbox", { name: "Comment on the whole canvas" }), "Nice{Enter}");
    expect(onAdd).toHaveBeenCalledWith("Nice");
    await user.click(screen.getByRole("tab", { name: /Settled/ }));
    expect(screen.getByText("Old one")).toBeTruthy();
  });
});

describe("CanvasTools", () => {
  const tools = (more: Partial<CanvasToolsProps> = {}) => {
    const setTool = vi.fn();
    const setKit = vi.fn();
    const onDraw = vi.fn();
    const { user } = show(
      <CanvasTools
        can="edit"
        tool="select"
        setTool={setTool}
        kit={{ sticky: "yellow", shape: "rect", pen: "ink", marker: "marigold", penSize: 4, stamp: "👍" }}
        setKit={setKit}
        icons={false}
        onIcons={() => {}}
        templates={[]}
        plans={[]}
        onTemplate={() => {}}
        onDraw={onDraw}
        onImage={() => {}}
        onItem={() => {}}
        {...more}
      />,
    );
    return { user, setTool, setKit, onDraw };
  };
  it("takes a tool, and remembers the paper that was picked", async () => {
    const { user, setTool, setKit } = tools();
    await user.click(button("Text"));
    expect(setTool).toHaveBeenLastCalledWith("text");
    await user.click(button("Sticky note"));
    await user.click(await screen.findByRole("button", { name: "Pink" }));
    expect(setKit).toHaveBeenLastCalledWith({ sticky: "pink" });
    expect(setTool).toHaveBeenLastCalledWith("sticky");
  });
  it("leaves out what somebody may not do", () => {
    tools({ can: "comment" });
    expect(button("Comment")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Text" })).toBeNull();
  });
  it("only looks and moves for somebody who reads", () => {
    tools({ can: "read" });
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });
  it("draws from text", async () => {
    const { user, onDraw } = tools({ defaultOpen: "draw", preview: (text) => <p>{`Seen: ${text}`}</p> });
    const field = await screen.findByRole("textbox", { name: "Diagram text" });
    await user.clear(field);
    await user.type(field, "A -> B");
    expect(screen.getByText("Seen: A -> B")).toBeTruthy();
    await user.click(button("Add diagram"));
    expect(onDraw).toHaveBeenCalledWith("A -> B");
  });
});

describe("floor plans", () => {
  const plan: FloorPlanData = {
    title: "Flat",
    unit: "m",
    area: "middle",
    corners: [
      { id: "a", x: 0, y: 0 },
      { id: "b", x: 400, y: 0 },
      { id: "c", x: 400, y: 300 },
      { id: "d", x: 0, y: 300 },
    ],
    walls: [
      { id: "ab", a: "a", z: "b", t: 14 },
      { id: "bc", a: "b", z: "c", t: 14 },
      { id: "cd", a: "c", z: "d", t: 14 },
      { id: "da", a: "d", z: "a", t: 14 },
    ],
    openings: [{ id: "o", wall: "ab", at: 200, w: 90, kind: "door" }],
    rooms: [{ id: "r", name: "Kitchen", x: 200, y: 150 }],
    lines: [],
  };
  it("FloorPlan says what it is, and opens at its name", async () => {
    const onOpen = vi.fn();
    const { user } = show(<FloorPlan plan={plan} onOpen={onOpen} />);
    expect(screen.getByRole("group", { name: "Flat: 1 room, 12.0 m²" })).toBeTruthy();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onOpen).toHaveBeenCalled();
  });
  it("FloorPlan picks, moves and deletes its parts with the keyboard", async () => {
    const onPart = vi.fn();
    const onChange = vi.fn();
    const { user } = show(
      <FloorPlan plan={plan} open part={{ kind: "opening", id: "o" }} onPart={onPart} onChange={onChange} />,
    );
    const door = button(/^Door, /);
    expect(door.getAttribute("aria-pressed")).toBe("true");
    act(() => door.focus());
    await user.keyboard("{ArrowRight}");
    expect(onChange.mock.lastCall?.[0].openings[0].at).toBe(201);
    await user.keyboard("{Backspace}");
    expect(onChange.mock.lastCall?.[0].openings).toEqual([]);
    expect(onPart).toHaveBeenLastCalledWith(null);
    act(() => screen.getAllByRole("button", { name: /^Wall, 4.00 m/ })[0]?.focus());
    await user.keyboard(" ");
    expect(onPart).toHaveBeenLastCalledWith({ kind: "wall", id: "ab" });
  });
  it("FloorBar sets the length of a wall", async () => {
    const onChange = vi.fn();
    const { user } = show(
      <FloorBar plan={plan} part={{ kind: "wall", id: "ab" }} onPart={() => {}} onChange={onChange} />,
    );
    const field = screen.getByRole("textbox", { name: "Length" });
    await user.clear(field);
    await user.type(field, "5{Enter}");
    const [next] = onChange.mock.lastCall as [FloorPlanData];
    const x = next.corners.map((c) => c.x);
    expect(Math.max(...x) - Math.min(...x)).toBe(500);
  });
  it("FloorTools changes the unit", async () => {
    const onChange = vi.fn();
    const { user } = show(
      <FloorTools
        plan={plan}
        onChange={onChange}
        tool="select"
        onTool={() => {}}
        opening="door"
        onOpening={() => {}}
        furniture={false}
        onFurniture={() => {}}
      />,
    );
    expect(button("Sizes in m").getAttribute("aria-pressed")).toBe("true");
    await user.click(button("Sizes in ft"));
    expect(onChange).toHaveBeenCalledWith({ ...plan, unit: "ft" });
  });
  it("FurniturePanel finds a piece by another name and adds it with Enter", async () => {
    const onAdd = vi.fn();
    const { user } = show(<FurniturePanel unit="m" onAdd={onAdd} onClose={() => {}} />);
    await user.type(screen.getByRole("textbox", { name: "Find furniture" }), "almirah");
    const piece = button(/^Wardrobe/);
    act(() => piece.focus());
    await user.keyboard("{Enter}");
    expect(onAdd).toHaveBeenCalledWith("wardrobe");
  });
  it("FurniturePanel says so when nothing matches", async () => {
    const { user } = show(<FurniturePanel unit="ft" onAdd={() => {}} onClose={() => {}} />);
    await user.type(screen.getByRole("textbox", { name: "Find furniture" }), "zzz");
    expect(screen.getByText('Nothing matches "zzz".')).toBeTruthy();
  });
});

describe("KnowledgeGraph", () => {
  it("is a picture with a name", () => {
    show(
      <KnowledgeGraph
        items={[{ id: "a", name: "Payment retries", kind: "page" }]}
        links={[]}
        projects={[]}
        size="mini"
        label="Payment retries and what it touches"
      />,
    );
    expect(screen.getByRole("img", { name: "Payment retries and what it touches" })).toBeTruthy();
  });
});

describe("OpeningScreen", () => {
  afterEach(() => void vi.useRealTimers());
  it("says that it is still opening only after a while", () => {
    vi.useFakeTimers();
    show(<OpeningScreen slow={2500} />);
    expect(screen.queryByText("Still opening.")).toBeNull();
    act(() => void vi.advanceTimersByTime(2600));
    expect(screen.getByText("Still opening.")).toBeTruthy();
  });
});

describe("BlockMenu", () => {
  const items: BlockChoice[] = [
    { id: "new", group: "Connect", label: "New table with views", mark: null, words: "database" },
    { id: "toc", group: "Insert", label: "Table of contents", mark: null },
    { id: "simple", group: "Insert", label: "Simple table", mark: null },
    { id: "text", group: "Turn into", label: "Text", mark: null, words: "plain" },
  ];
  it("puts names that start with the letters first, and keeps groups together", () => {
    expect(findBlocks(items, "tab").map((c) => c.id)).toEqual(["toc", "simple", "new"]);
    expect(findBlocks(items, "DATAB").map((c) => c.id)).toEqual(["new"]);
    expect(findBlocks(items, "")).toHaveLength(4);
  });
  function Field({ command, onClose }: { command: (c: BlockChoice) => void; onClose?: () => void }) {
    const [field, setField] = useState<HTMLElement | null>(null);
    return (
      <>
        <input ref={setField} aria-label="Words" />
        <BlockMenu items={items} command={command} field={field} onClose={onClose} />
      </>
    );
  }
  it("takes the arrows, Enter and Escape from the words, which keep the cursor", async () => {
    const command = vi.fn();
    const onClose = vi.fn();
    const { user } = show(<Field command={command} onClose={onClose} />);
    const words = screen.getByRole("textbox");
    await user.click(words);
    await user.keyboard("{ArrowDown}{ArrowDown}");
    const now = screen.getByRole("option", { selected: true });
    expect(now.textContent).toContain("Simple table");
    expect(words.getAttribute("aria-activedescendant")).toBe(now.id);
    await user.keyboard("{Enter}");
    expect(command).toHaveBeenCalledWith(items[2]);
    await user.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}{Tab}");
    expect(command).toHaveBeenLastCalledWith(items[3]);
    expect(document.activeElement).toBe(words);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
  it("picks with the pointer, and says when nothing matches", async () => {
    const command = vi.fn();
    const { user, rerender } = show(<BlockMenu items={items} command={command} />);
    await user.click(screen.getByRole("option", { name: "Text" }));
    expect(command).toHaveBeenCalledWith(items[3]);
    rerender(<BlockMenu items={[]} command={command} />);
    expect(screen.getByRole("status").textContent).toContain("Nothing matches");
  });
});

describe("PageComments", () => {
  const talks: PageTalk[] = [
    {
      id: "t1",
      quote: "8 and 30 seconds",
      messages: [
        { id: "a", by: "Ravi Menon", when: "2 h ago", text: "20?" },
        { id: "b", by: "Asha Kumar", when: "1 h ago", text: "Fine", own: true },
      ],
    },
    {
      id: "t2",
      quote: "UPI fails",
      messages: [{ id: "c", by: "Ravi Menon", when: "yesterday", text: "Cards too?" }],
      settled: { by: "Asha Kumar", when: "3 h ago" },
    },
  ];
  it("opens a conversation, answers with Enter and changes one's own words", async () => {
    const onAt = vi.fn();
    const onReply = vi.fn();
    const onEdit = vi.fn();
    const { user, rerender } = show(<PageComments talks={talks} onAt={onAt} onClose={() => {}} />);
    await user.click(button(/8 and 30 seconds/));
    expect(onAt).toHaveBeenCalledWith("t1");
    rerender(
      <PageComments talks={talks} at="t1" onAt={onAt} onReply={onReply} onEdit={onEdit} onClose={() => {}} />,
    );
    await user.type(screen.getByRole("textbox", { name: "Reply" }), "Good{Enter}");
    expect(onReply).toHaveBeenCalledWith("t1", "Good");
    // Only the person who wrote something can change it.
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    await user.click(button("Edit this answer"));
    await user.keyboard(" by me{Enter}");
    expect(onEdit).toHaveBeenCalledWith("t1", "b", "Fine by me");
  });
  it("shows the tab of the conversation that is open, and opens a settled one again", async () => {
    const onSettle = vi.fn();
    const { user } = show(
      <PageComments talks={talks} at="t2" onAt={() => {}} onSettle={onSettle} onClose={() => {}} />,
    );
    expect(screen.getByText("Settled by Asha Kumar, 3 h ago")).toBeTruthy();
    await user.click(button("Open again"));
    expect(onSettle).toHaveBeenCalledWith("t2", false);
  });
  it("waits for the first words about something that was just marked", async () => {
    const onBegin = vi.fn();
    const onCancel = vi.fn();
    const { user } = show(
      <PageComments
        talks={[]}
        draft="two thirds"
        onAt={() => {}}
        onBegin={onBegin}
        onCancel={onCancel}
        onClose={() => {}}
      />,
    );
    await user.keyboard("Over a month?{Enter}");
    expect(onBegin).toHaveBeenCalledWith("Over a month?");
    await user.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalled();
  });
});

describe("PageEditor", () => {
  const text = (words: string, ...marks: string[]): PageNode => ({
    type: "text",
    text: words,
    ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}),
  });
  const p = (...content: PageNode[]): PageNode => ({ type: "paragraph", content });
  const doc = (...content: PageNode[]): PageDoc => ({ type: "doc", content });
  const items: PageEditorProps["items"] = (id) =>
    ({
      cache: { type: "issue", title: "Cache the menu", key: "ORD-42" } as const,
      redis: { type: "secret", title: "Redis URL", secret: "key" } as const,
      old: { type: "page", title: "Load test", trashed: true } as const,
    })[id];
  const page = () => screen.getByRole("textbox", { name: "Page" });
  /** Puts the cursor into the first words that say this. */
  const into = (words: string, at: number) => {
    const node = screen.getByText(words).firstChild as Text;
    getSelection()?.setBaseAndExtent(node, at, node, at);
    return node;
  };
  /** What a browser does when somebody types: it asks, changes the words and says so. */
  const typing = (node: Text, value: string) => {
    act(() => {
      node.data = value;
      fireEvent(page(), new InputEvent("input", { bubbles: true, inputType: "insertText" }));
    });
  };
  const asks = (inputType: string) => {
    const event = createEvent(
      "beforeinput",
      page(),
      { bubbles: true, cancelable: true },
      { EventType: "InputEvent" },
    );
    Object.defineProperty(event, "inputType", { value: inputType });
    fireEvent(page(), event);
    return !event.defaultPrevented;
  };

  it("reports what is written, with the looks of the words around it", () => {
    const onChange = vi.fn();
    show(
      <PageEditor
        doc={doc(p(text("Read "), text("forty times", "bold"), { type: "mention", attrs: { id: "cache" } }))}
        items={items}
        onChange={onChange}
      />,
    );
    typing(into("forty times", 2), "fifty times");
    expect(onChange).toHaveBeenLastCalledWith(
      doc(p(text("Read "), text("fifty times", "bold"), { type: "mention", attrs: { id: "cache" } })),
    );
  });
  it("keeps the words in place while somebody writes, and shows a change from outside", () => {
    function Page({ first }: { first: string }) {
      const [now, setNow] = useState(doc(p(text(first))));
      return (
        <>
          <PageEditor doc={now} onChange={setNow} />
          <button type="button" onClick={() => setNow(doc(p(text("From elsewhere"))))}>
            Sync
          </button>
        </>
      );
    }
    show(<Page first="One" />);
    const node = into("One", 1);
    typing(node, "One two");
    typing(node, "One two three");
    expect(node.isConnected).toBe(true);
    fireEvent.click(button("Sync"));
    expect(node.isConnected).toBe(false);
    expect(page().textContent).toBe("From elsewhere");
  });
  it("lets the browser change words, but not blocks", () => {
    show(<PageEditor doc={doc(p(text("First")), p(text("Second")))} />);
    const first = into("First", 2);
    expect(asks("insertText")).toBe(true);
    expect(asks("insertParagraph")).toBe(false);
    getSelection()?.setBaseAndExtent(first, 1, screen.getByText("Second").firstChild as Text, 2);
    expect(asks("deleteContentBackward")).toBe(false);
  });
  it("shows how to begin in an empty page, and starts it with the first words", () => {
    const onChange = vi.fn();
    show(<PageEditor doc={doc()} onChange={onChange} />);
    const line = page().querySelector("p") as HTMLElement;
    expect(line.dataset.placeholder).toBe("Write, or press / for blocks");
    act(() => {
      line.textContent = "Hello";
      getSelection()?.collapse(line.firstChild, 5);
      fireEvent(page(), new InputEvent("input", { bubbles: true, inputType: "insertText" }));
    });
    expect(onChange).toHaveBeenLastCalledWith(doc(p(text("Hello"))));
    expect(line.isConnected).toBe(true);
    expect(line.dataset.placeholder).toBeUndefined();
  });
  it("ticks a to-do with the keyboard", async () => {
    const onChange = vi.fn();
    const todo = (checked: boolean): PageNode => ({
      type: "taskItem",
      attrs: { checked },
      content: [p(text("Clear it"))],
    });
    const { user } = show(
      <PageEditor doc={doc({ type: "taskList", content: [todo(false)] })} onChange={onChange} />,
    );
    const box = screen.getByRole("checkbox", { name: "Done: Clear it" });
    act(() => box.focus());
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith(doc({ type: "taskList", content: [todo(true)] }));
    expect(box).toHaveProperty("checked", true);
  });
  it("opens a toggle, which is no change of the page", async () => {
    const onChange = vi.fn();
    const { user } = show(
      <PageEditor
        doc={doc({
          type: "details",
          content: [
            { type: "detailsSummary", content: [text("What we tried")] },
            { type: "detailsContent", content: [p(text("A cache in each server"))] },
          ],
        })}
        onChange={onChange}
      />,
    );
    expect(screen.queryByText("A cache in each server")).toBeNull();
    await user.click(button("Show what is inside"));
    expect(screen.getByText("A cache in each server")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });
  it("changes code, its language and the colour of a callout", async () => {
    const onChange = vi.fn();
    const code = (words: string, language: string): PageNode => ({
      type: "codeBlock",
      attrs: { language },
      content: [text(words)],
    });
    const callout = (tone: string): PageNode => ({
      type: "callout",
      attrs: { emoji: "🔑", tone },
      content: [p(text("Clear one kitchen"))],
    });
    const { user } = show(<PageEditor doc={doc(code("a", "bash"), callout("green"))} onChange={onChange} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Code, Shell" }), { target: { value: "ab" } });
    expect(onChange).toHaveBeenLastCalledWith(doc(code("ab", "bash"), callout("green")));
    await user.click(button("Language: Shell"));
    await user.click(await screen.findByRole("button", { name: "SQL" }));
    expect(onChange).toHaveBeenLastCalledWith(doc(code("ab", "sql"), callout("green")));
    await user.click(button("Blue background"));
    expect(onChange).toHaveBeenLastCalledWith(doc(code("ab", "sql"), callout("blue")));
  });
  it("opens items here or beside the page, and never shows a secret", async () => {
    const onOpen = vi.fn();
    const { user } = show(
      <PageEditor
        doc={doc(
          p({ type: "mention", attrs: { id: "cache" } }, { type: "mention", attrs: { id: "redis" } }),
          { type: "itemEmbed", attrs: { id: "redis" } },
        )}
        items={items}
        onOpen={onOpen}
      />,
    );
    await user.click(button("Cache the menu ORD-42"));
    expect(onOpen).toHaveBeenLastCalledWith("cache", false);
    fireEvent.click(button("Cache the menu ORD-42"), { altKey: true });
    expect(onOpen).toHaveBeenLastCalledWith("cache", true);
    expect(screen.getByText("Hidden until you open the vault")).toBeTruthy();
  });
  it("says what isn't there, and takes it off the page", async () => {
    const onChange = vi.fn();
    const card = (id: string): PageNode => ({ type: "itemEmbed", attrs: { id } });
    const { user, rerender } = show(
      <PageEditor doc={doc(card("old"), card("gone"))} items={items} onChange={onChange} />,
    );
    expect(screen.getByText("This item is in the trash")).toBeTruthy();
    expect(screen.getByText("An item was deleted")).toBeTruthy();
    await user.click(screen.getAllByRole("button", { name: "Take it off the page" })[1] as HTMLElement);
    expect(onChange).toHaveBeenLastCalledWith(doc(card("old")));
    rerender(<PageEditor doc={doc(card("gone"))} items={items} team />);
    expect(screen.getByText("Not here, or not open to you")).toBeTruthy();
  });
  it("can only be read without editable, and follows no address that runs something", () => {
    const link = (words: string, href: string): PageNode => ({
      type: "text",
      text: words,
      marks: [{ type: "link", attrs: { href } }],
    });
    show(
      <PageEditor
        editable={false}
        doc={doc(p(link("Bank", "https://example.com"), link("Trap", "javascript:alert(1)")), {
          type: "taskList",
          content: [{ type: "taskItem", content: [p(text("Later"))] }],
        })}
      />,
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("checkbox")).toHaveProperty("disabled", true);
    expect(screen.getByText("Bank").getAttribute("href")).toBe("https://example.com");
    expect(screen.getByText("Trap").getAttribute("href")).toBeNull();
  });
  it("lists its headings, and marks only open conversations", async () => {
    const onTalk = vi.fn();
    const talk = (words: string, id: string): PageNode => ({
      type: "text",
      text: words,
      marks: [{ type: "talk", attrs: { id } }],
    });
    const { user } = show(
      <PageEditor
        doc={doc(
          { type: "toc" },
          { type: "heading", attrs: { level: 2 }, content: [text("What is left")] },
          p(talk("open one", "a"), talk("settled one", "b")),
        )}
        talks={["a"]}
        onTalk={onTalk}
      />,
    );
    const contents = within(screen.getByRole("navigation", { name: "Contents" }));
    expect(contents.getByRole("button", { name: "What is left" })).toBeTruthy();
    await user.click(screen.getByText("settled one"));
    expect(onTalk).not.toHaveBeenCalled();
    await user.click(screen.getByText("open one"));
    expect(onTalk).toHaveBeenCalledWith("a");
  });
  it("leaves blocks it doesn't know to the app, or says that it can't show them", () => {
    const { rerender } = show(<PageEditor doc={doc({ type: "voiceNote" })} />);
    expect(screen.getByText("This part of the page can't be shown here.")).toBeTruthy();
    rerender(<PageEditor doc={doc({ type: "voiceNote" })} draw={() => <p>A recording</p>} />);
    expect(screen.getByText("A recording")).toBeTruthy();
  });
});
