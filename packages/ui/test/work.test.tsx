import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { issueOptions, sampleIssues } from "../gallery/issues";
import {
  type CalcLine,
  Calculation,
  DatabaseTable,
  type DatabaseTableProps,
  type Habit,
  HabitTicks,
  IssueCard,
  IssueDetails,
  type IssueDetailsProps,
  IssueRow,
  type PadBlock,
  QrCode,
  RecoveryKey,
  Scratchpad,
  Steps,
  StudyReview,
  type TableActs,
  TableChart,
  type TableColumn,
  type TableLook,
  type TableRow,
  Terminal,
  TerminalDock,
  type TerminalProps,
  type TerminalSession,
  TerminalTasks,
  Timeline,
  type TimelineBar,
  VaultEntry,
  type VaultEntryProps,
  VoicePlayer,
} from "../src";
import { isoDay } from "../src/lib/days";
import { show } from "./show";

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const textIn = (field: HTMLElement) => (field as HTMLInputElement).value;
/** A line of the menu that is opening. */
const item = (name: string | RegExp) => screen.findByRole("menuitem", { name });

describe("Steps", () => {
  it("says which step is now and which are behind", () => {
    show(<Steps at={1} names={["Name", "Passphrase", "Recovery key"]} />);
    const [first, now, last] = screen.getAllByRole("listitem");
    expect(first?.contains(screen.getByRole("img", { name: /done/i }))).toBe(true);
    expect(now?.getAttribute("aria-current")).toBe("step");
    expect(last?.hasAttribute("aria-current")).toBe(false);
  });
});

describe("QrCode", () => {
  it("draws the squares it is given and says what it is", () => {
    const { container } = show(
      <QrCode
        squares={[
          [true, false],
          [false, true],
        ]}
        label="Pair this phone"
      />,
    );
    expect(screen.getByRole("img", { name: "Pair this phone" })).toBeTruthy();
    expect(container.querySelector("path, rect")).not.toBeNull();
  });
});

describe("RecoveryKey", () => {
  const key = "K7TM-4QXA-9RWD-D4HZ";
  const open = () => {
    const acts = { onDone: vi.fn(), onCopy: vi.fn(), onSave: vi.fn(), onLater: vi.fn() };
    return { ...acts, ...show(<RecoveryKey value={key} action="Open the vault" {...acts} />) };
  };
  it("goes on only when the last four are right", async () => {
    const { user, onDone } = open();
    const field = screen.getByRole("textbox", { name: "Type its last four characters" });
    await user.type(field, "AAAA{Enter}");
    expect(onDone).not.toHaveBeenCalled();
    expect(await screen.findByText(/aren't the last four/)).toBeTruthy();
    await user.clear(field);
    await user.type(field, "d4hz{Enter}");
    expect(onDone).toHaveBeenCalledOnce();
  });
  it("copies, saves and waits when it is asked to", async () => {
    const { user, onCopy, onSave, onLater } = open();
    await user.click(button(/copy/i));
    await user.click(button("Save as a file"));
    await user.click(button("Remind me later"));
    for (const act of [onCopy, onSave, onLater]) expect(act).toHaveBeenCalledOnce();
  });
});

describe("HabitTicks", () => {
  const habit = (id: string, more: Partial<Habit> = {}): Habit => ({
    id,
    name: id,
    icon: "🚶",
    tone: "green",
    days: [1, 2, 3, 4, 5, 6, 7],
    done: [],
    ...more,
  });
  it("shows the habits of the day and ticks one", async () => {
    const onTick = vi.fn();
    const { user } = show(
      <HabitTicks
        habits={[habit("Walk"), habit("Read", { done: [isoDay()] }), habit("Never", { days: [] })]}
        day={isoDay()}
        onTick={onTick}
        onAll={() => {}}
      />,
    );
    expect(screen.getByText("1 of 2")).toBeTruthy();
    expect(screen.queryByText("Never")).toBeNull();
    expect(button(/^Read,/).getAttribute("aria-pressed")).toBe("true");
    await user.tab();
    await user.click(button(/^Walk,/));
    expect(onTick).toHaveBeenCalledWith("Walk", isoDay());
  });
  it("offers the first habit", async () => {
    const onStart = vi.fn();
    const { user } = show(
      <HabitTicks habits={[]} day={isoDay()} onTick={() => {}} onAll={() => {}} onStart={onStart} />,
    );
    await user.click(button("Start a habit"));
    expect(onStart).toHaveBeenCalledOnce();
  });
  it("can't tick a day that hasn't come", () => {
    show(<HabitTicks habits={[habit("Walk")]} day={isoDay(1)} onTick={() => {}} onAll={() => {}} />);
    expect(button(/^Walk,/)).toHaveProperty("disabled", true);
  });
});

describe("VoicePlayer", () => {
  it("can't play a sound that isn't here, and says so", () => {
    show(<VoicePlayer seconds={94} peaks={[0.2, 0.9]} />);
    expect(button(/play|sound/i)).toHaveProperty("disabled", true);
    expect(screen.getByText("1:34", { exact: false })).toBeTruthy();
  });
  it("moves its place with the arrow keys", async () => {
    const { user } = show(<VoicePlayer seconds={100} url="blob:sound" />);
    const place = screen.getByRole("slider", { name: "Position" });
    act(() => place.focus());
    await user.keyboard("{ArrowRight}");
    expect(Number(place.getAttribute("aria-valuenow"))).toBeGreaterThan(0);
    await user.keyboard("{Home}");
    expect(place.getAttribute("aria-valuenow")).toBe("0");
  });
});

describe("StudyReview", () => {
  const card = {
    id: "a",
    front: "What is a quorum?",
    back: "More than half",
    next: { again: 0, hard: 1, good: 3, easy: 7 },
  };
  it("shows the answer with Space and takes a number for how well it went", async () => {
    const onAnswer = vi.fn();
    const props = { card, at: 0, total: 3, onAnswer, onLeave: vi.fn() };
    const { user } = show(<StudyReview {...props} />);
    expect(screen.queryByRole("button", { name: /^Good/ })).toBeNull();
    await user.keyboard(" ");
    expect(await screen.findByRole("button", { name: /Good/ })).toBeTruthy();
    await user.keyboard("3");
    expect(onAnswer).toHaveBeenCalledWith("good");
  });
});

describe("TableChart", () => {
  it("says the numbers as a table and changes its form", async () => {
    const onChange = vi.fn();
    const { user } = show(
      <TableChart
        points={[
          { id: "a", name: "Dosa", value: 40 },
          { id: "b", name: "Thali", value: 20 },
        ]}
        choice={{ form: "bar", how: "sum", of: "earns", by: "dish" }}
        onChange={onChange}
        numbers={[["earns", "Earns"]]}
        groups={[["dish", "Dish"]]}
      />,
    );
    await user.click(button("As numbers"));
    expect(within(screen.getByRole("table")).getByText("Thali")).toBeTruthy();
    await user.click(screen.getByRole("radio", { name: "Line" }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ form: "line", by: "dish" }));
  });
});

describe("Timeline", () => {
  const bar: TimelineBar = {
    id: "a",
    name: "Faster menu",
    tone: "green",
    start: isoDay(0),
    end: isoDay(3),
  };
  const open = (more: Partial<TimelineBar> = {}) => {
    const onMove = vi.fn();
    const onOpen = vi.fn();
    const shown = show(
      <Timeline
        label="Projects"
        zoom="weeks"
        lanes={[{ id: "all", bars: [{ ...bar, onOpen, ...more }] }]}
        onMove={onMove}
      />,
    );
    return { ...shown, onMove, onOpen };
  };
  it("moves a bar with the arrow keys, and only its end with Shift", async () => {
    const { container, user, onMove } = open();
    const grip = container.querySelector<HTMLElement>('[aria-label*=" to "]');
    act(() => grip?.focus());
    await user.keyboard("{ArrowRight}");
    expect(onMove).toHaveBeenLastCalledWith("a", isoDay(1), isoDay(4));
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(onMove).toHaveBeenLastCalledWith("a", isoDay(0), isoDay(4));
  });
  it("gives a row without days a week", async () => {
    const { user, onMove } = open({ start: undefined, end: undefined });
    await user.click(button(/Give it a week/));
    expect(onMove).toHaveBeenCalledWith("a", isoDay(0), expect.any(String));
  });
});

const issue = sampleIssues["42"];
const everything = new Set(["key", "labels", "due", "estimate", "assignee"] as const);

describe("IssueRow and IssueCard", () => {
  it("opens, and changes the status from its mark", async () => {
    const onChange = vi.fn();
    const onOpen = vi.fn();
    const { user } = show(
      <ul>
        <IssueRow
          issue={issue}
          options={issueOptions}
          show={everything}
          onChange={onChange}
          onOpen={onOpen}
        />
      </ul>,
    );
    await user.click(screen.getByText(issue.title));
    expect(onOpen).toHaveBeenCalledOnce();
    await user.click(button(/status/i));
    await user.click(await item("Done"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ state: "done" }));
  });
  it("opens a card with Enter", async () => {
    const onOpen = vi.fn();
    const { user } = show(
      <IssueCard
        issue={issue}
        options={issueOptions}
        show={everything}
        onChange={() => {}}
        onOpen={onOpen}
        tabIndex={0}
      />,
    );
    act(() => screen.getByText(issue.title).closest<HTMLElement>("[tabindex], button, a")?.focus());
    await user.keyboard("{Enter}");
    expect(onOpen).toHaveBeenCalled();
  });
});

describe("IssueDetails", () => {
  const open = (more: Partial<IssueDetailsProps> = {}) => {
    const acts = { onChange: vi.fn(), onTitle: vi.fn(), onOpen: vi.fn(), onAddStep: vi.fn() };
    return { ...acts, ...show(<IssueDetails issue={issue} options={issueOptions} {...acts} {...more} />) };
  };
  it("changes a property from its menu", async () => {
    const { user, onChange } = open();
    await user.click(button(/^Assignee: ?Asha Kumar$/));
    await user.click(await item(/Ravi Menon/));
    expect(onChange).toHaveBeenCalledWith({ assignee: "ravi" });
  });
  it("adds a smaller step with Enter", async () => {
    const { user, onAddStep } = open({ steps: [] });
    await user.type(screen.getByRole("textbox", { name: "Add a step" }), "Measure it{Enter}");
    expect(onAddStep).toHaveBeenCalledWith("Measure it");
  });
  it("has nothing to press for somebody who can only read", () => {
    open({ can: "read" });
    expect(screen.getByText("You can read this, but not change it.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Priority/ })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Add a step" })).toBeNull();
  });
});

const lines: CalcLine[] = [
  { kind: "result", label: "Rent", text: "₹42,000", uses: [], marks: [] },
  { kind: "error", error: "Nothing is called Stff", uses: [], marks: [] },
];
const padActs = () => ({
  onTitle: vi.fn(),
  onIcon: vi.fn(),
  onText: vi.fn(),
  onLanguage: vi.fn(),
  onName: vi.fn(),
  onFold: vi.fn(),
  onWrap: vi.fn(),
  onRunning: vi.fn(),
  onAdd: vi.fn(),
  onDuplicate: vi.fn(),
  onMove: vi.fn(),
  onDelete: vi.fn(),
  onCopy: vi.fn(),
  onDownload: vi.fn(),
  onCompare: vi.fn(),
  onResult: vi.fn(),
});

describe("Scratchpad", () => {
  const blocks: PadBlock[] = [
    { id: "a", language: "text", text: "Call the hall", name: "Notes" },
    { id: "b", language: "shell", text: "ping printer", name: "Is it there?" },
  ];
  const open = () => {
    const acts = padActs();
    const props = {
      title: "Printer",
      blocks,
      languages: [["shell", "Shell"]] as const,
      counts: { lines: 2, words: 5, size: "25 B" },
      tools: () => null,
      send: () => null,
      ...acts,
    };
    return { ...acts, ...show(<Scratchpad {...props} />) };
  };
  it("passes on what is typed", async () => {
    const { user, onText } = open();
    const [field] = screen.getAllByRole("textbox").filter((el) => el.tagName === "TEXTAREA");
    if (!field) throw new Error("There is no field");
    await user.type(field, "!");
    expect(onText).toHaveBeenCalledWith("a", "Call the hall!");
  });
  it("moves a block from its grip with the arrow keys", async () => {
    const { user, onMove } = open();
    const [grip] = screen.getAllByRole("button", { name: /^Move this block/ });
    act(() => grip?.focus());
    await user.keyboard("{ArrowDown}");
    expect(onMove).toHaveBeenCalledWith("a", 1);
  });
});

describe("Calculation", () => {
  it("shows the finished results, and copies one", async () => {
    const acts = padActs();
    const props = {
      id: "calc",
      title: "Dinner",
      text: "Rent 42,000\nStff × 12",
      lines,
      languages: [],
      counts: { lines: 2, words: 5, size: "25 B" },
      tools: () => null,
      send: () => null,
      ...acts,
    };
    const { user } = show(<Calculation {...props} />);
    expect(screen.getByRole("note").textContent).toContain("Nothing is called Stff");
    await user.click(button("Rent: ₹42,000"));
    await user.click(await item("Copy ₹42,000"));
    expect(acts.onResult).toHaveBeenCalledWith(0, "copy");
  });
});

describe("Terminal", () => {
  const session: TerminalSession = {
    id: "one",
    name: "Ordering app",
    path: "Ordering app",
    lines: [{ id: "1", kind: "out", parts: ["3 passed"] }],
    past: ["npm test", "git status"],
  };
  const open = (more: Partial<TerminalSession> = {}, props: Partial<TerminalProps> = {}) => {
    const acts = {
      onTab: vi.fn(),
      onNew: vi.fn(),
      onSplit: vi.fn(),
      onClose: vi.fn(),
      onRename: vi.fn(),
      onRun: vi.fn(),
      onClear: vi.fn(),
      onActive: vi.fn(),
      onAnswer: vi.fn(),
      onAct: vi.fn(),
      onOpen: vi.fn(),
    };
    const shown = show(
      <Terminal
        sessions={[{ ...session, ...more }]}
        active="one"
        tab="terminal"
        projects={[]}
        {...acts}
        {...props}
      />,
    );
    return { ...acts, ...shown };
  };
  it("runs a line, and brings earlier ones back with the arrows", async () => {
    const { user, onRun } = open();
    const field = screen.getByRole("textbox", { name: "Command in Ordering app" });
    await user.type(field, "ls{Enter}");
    expect(onRun).toHaveBeenCalledWith("one", "ls");
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(textIn(field)).toBe("git status");
    await user.keyboard("{ArrowDown}");
    expect(textIn(field)).toBe("npm test");
  });
  it("asks before a command reads the vault: the first button has the focus, and Escape stops", async () => {
    const { user, onAnswer } = open({
      ask: {
        command: "redis-cli -u $REDIS_URL",
        uses: [{ id: "r", name: "Redis URL" }],
        project: "Ordering",
      },
    });
    expect(screen.getByRole("alertdialog", { name: "This reads the vault" })).toBeTruthy();
    expect(document.activeElement).toBe(button("Run it"));
    await user.keyboard("{Escape}");
    expect(onAnswer).toHaveBeenCalledWith("one", "stop");
  });
  it("puts the focus on Skip when a command can delete something", () => {
    open({ ask: { command: "rm -rf build", harm: true } });
    expect(document.activeElement).toBe(button("Skip"));
  });
  it("changes its height from the keyboard", async () => {
    const onHeight = vi.fn();
    const { user } = show(
      <TerminalDock open height={280} onHeight={onHeight}>
        <p>Terminal</p>
      </TerminalDock>,
    );
    act(() => screen.getByRole("separator", { name: "Panel height" }).focus());
    await user.keyboard("{ArrowUp}");
    expect(onHeight.mock.lastCall?.[0]).toBeGreaterThan(280);
  });
  it("runs a task", async () => {
    const onRun = vi.fn();
    const none = () => {};
    const { user } = show(
      <TerminalTasks
        commands={[{ id: "t", name: "Run the tests", run: "npm test" }]}
        runbooks={[{ id: "r", name: "Drain the queue", steps: 3 }]}
        folder="~/code"
        names={[]}
        onRun={onRun}
        onAdd={none}
        onRemove={none}
        onOpen={none}
        onNewRunbook={none}
        onFolder={none}
        onAskAgain={none}
      />,
    );
    await user.click(button("Run Run the tests"));
    expect(onRun).toHaveBeenCalledWith({ command: "t" });
  });
});

describe("VaultEntry", () => {
  const open = (more: Partial<VaultEntryProps> = {}) => {
    const acts = {
      onDraft: vi.fn(),
      onEdit: vi.fn(),
      onSave: vi.fn(),
      onCancel: vi.fn(),
      onAddField: vi.fn(),
      onKind: vi.fn(),
      onShow: vi.fn(),
      onCopy: vi.fn(),
      onCopyCode: vi.fn(),
      onIcon: vi.fn(),
      onStar: vi.fn(),
    };
    const entry: VaultEntryProps["entry"] = {
      id: "e",
      title: "Code host",
      kind: "login",
      changed: "today",
      fields: [
        { id: "user", label: "Username", type: "text", value: "asha@tiffin.example" },
        { id: "pass", label: "Password", type: "hidden" },
      ],
    };
    const props = {
      entry,
      readCode: async () => null,
      make: () => ({ value: "Tq7", level: 3 as const }),
      ...acts,
      ...more,
    };
    return { ...acts, entry, ...show(<VaultEntry {...props} />) };
  };
  it("copies a covered value without showing it, and asks before it shows one", async () => {
    const { user, onCopy, onShow } = open();
    const [copy] = screen.getAllByRole("button", { name: /copy.*password/i });
    if (copy) await user.click(copy);
    expect(onCopy).toHaveBeenCalledWith("pass");
    expect(onShow).not.toHaveBeenCalled();
    await user.click(button(/show.*password/i));
    expect(onShow).toHaveBeenCalledWith("pass", true);
  });
  it("saves a draft with the keyboard, and keeps nothing itself", async () => {
    const draft = { title: "Riders", kind: "login" as const, fields: [] };
    const { user, onDraft, onSave } = open({ draft });
    const name = screen.getByDisplayValue("Riders");
    await user.type(name, "!");
    expect(onDraft).toHaveBeenCalledWith(expect.objectContaining({ title: "Riders!" }));
    expect(textIn(name)).toBe("Riders");
    fireEvent.keyDown(name, { key: "Enter", ctrlKey: true, metaKey: true });
    expect(onSave).toHaveBeenCalled();
  });
  it("shows only a name and a kind before its vault is joined", () => {
    open({ join: { how: "device", from: "Office Mac", count: 1, onJoin: () => true } });
    expect(screen.queryByText("asha@tiffin.example")).toBeNull();
    expect(screen.getByLabelText("Passphrase")).toBeTruthy();
  });
});

describe("DatabaseTable", () => {
  const columns: TableColumn[] = [
    { id: "item", name: "Item", type: "text" },
    {
      id: "group",
      name: "Group",
      type: "select",
      options: [
        { id: "ads", name: "Marketing", color: "pink" },
        { id: "hall", name: "Kitchen", color: "marigold" },
      ],
    },
    { id: "planned", name: "Planned", type: "number", sum: true, money: true },
    { id: "track", name: "On track?", type: "ai", ready: true },
  ];
  const rows: TableRow[] = [
    { id: "a", cells: { item: "Banner ads", group: "ads", planned: 60000, track: "Fine" } },
    { id: "b", cells: { item: "Rider bonus", group: "hall", planned: 80000, track: "" } },
    { id: "c", cells: { item: "SMS credits", group: "ads", planned: null, track: "" } },
  ];
  const look = (more: Partial<TableLook> = {}): TableLook => ({
    id: "main",
    name: "Table",
    kind: "table",
    filters: [],
    sort: [],
    ...more,
  });
  const open = (more: Partial<TableLook> = {}, props: Partial<DatabaseTableProps> = {}) => {
    const acts = {
      onTitle: vi.fn(),
      onIcon: vi.fn(),
      onCell: vi.fn(),
      onOption: vi.fn(() => "made"),
      onFill: vi.fn(),
      onFollow: vi.fn(),
      onAddRow: vi.fn(() => "new"),
      onDeleteRow: vi.fn(),
      onMoveRow: vi.fn(),
      onAddColumn: vi.fn(() => undefined),
      onColumn: vi.fn(),
      onWiden: vi.fn(),
      onMoveColumn: vi.fn(),
      onDeleteColumn: vi.fn(),
      onSetUp: vi.fn(),
      onAddLook: vi.fn(() => undefined),
      onCopyLook: vi.fn(),
      onDeleteLook: vi.fn(),
      onTakeBack: vi.fn(),
    } satisfies TableActs;
    const more2 = {
      onLook: vi.fn(),
      onLookChange: vi.fn(),
      onFind: vi.fn(),
      onShowAll: vi.fn(),
      onOpen: vi.fn(),
    };
    const shown = show(
      <DatabaseTable
        title="Launch budget"
        columns={columns}
        rows={rows}
        looks={[look(more), look({ id: "other", name: "Other" })]}
        look="main"
        find=""
        people={[]}
        numbers={{
          read: (typed) => (/^[\d,]+$/.test(typed) ? Number(typed.replace(/,/g, "")) : null),
          write: (n) => `₹${n}`,
          plain: String,
        }}
        acts={acts}
        {...more2}
        {...props}
      />,
    );
    return { ...acts, ...more2, ...shown };
  };
  const line = (name: string) => {
    const found = screen.getByRole("button", { name: `Open ${name}` }).closest("tr");
    if (!found) throw new Error(`There is no row called ${name}`);
    return within(found);
  };

  it("adds up what shows, and reads a number the way it was typed", async () => {
    const { user, onCell } = open();
    expect(screen.getByText("₹140000")).toBeTruthy();
    const field = line("Banner ads").getByRole("textbox", { name: "Planned" });
    expect(textIn(field)).toBe("₹60000");
    await user.click(field);
    expect(textIn(field)).toBe("60000");
    await user.clear(field);
    await user.type(field, "61,500{Enter}");
    expect(onCell).toHaveBeenCalledWith("a", "planned", 61500);
  });
  it("keeps the number when words are typed", async () => {
    const { user, onCell } = open();
    const field = line("Banner ads").getByRole("textbox", { name: "Planned" });
    await user.clear(field);
    await user.type(field, "soon{Enter}");
    expect(onCell).not.toHaveBeenCalled();
    expect(textIn(field)).toBe("₹60000");
  });
  it("picks a scratchpad result with = in an empty cell", async () => {
    const { user, onFollow } = open();
    await user.type(line("SMS credits").getByRole("textbox", { name: "Planned" }), "=");
    expect(onFollow).toHaveBeenCalledWith("c", "planned");
  });
  it("picks a choice, or makes the one that was typed", async () => {
    const { user, onCell, onOption } = open();
    await user.click(line("Banner ads").getByRole("button", { name: "Group: Marketing" }));
    await user.type(await screen.findByRole("textbox", { name: "Find or make a choice" }), "Hosting{Enter}");
    expect(onOption).toHaveBeenCalledWith("group", "Hosting");
    expect(onCell).toHaveBeenCalledWith("a", "group", "made");
  });
  it("brings back what AI wrote with Escape", async () => {
    const { user, onCell } = open();
    const field = line("Banner ads").getByRole("textbox", { name: "On track?" });
    await user.type(field, " enough{Escape}");
    expect(textIn(field)).toBe("Fine");
    expect(onCell).not.toHaveBeenCalled();
  });
  it("moves a row with Option, Shift and an arrow, and takes it back", async () => {
    const { user, onMoveRow, onTakeBack } = open();
    await user.click(line("Banner ads").getByRole("textbox", { name: "Item" }));
    await user.keyboard("{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}");
    expect(onMoveRow).toHaveBeenCalledWith("a", { after: "b" });
    fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    fireEvent.keyDown(document.body, { key: "z", metaKey: true });
    expect(onTakeBack).toHaveBeenCalledOnce();
  });
  it("doesn't move rows by hand in a sorted view, and says why", async () => {
    const { user, onMoveRow } = open({ sort: [{ column: "item" }] });
    await user.click(line("Banner ads").getByRole("textbox", { name: "Item" }));
    await user.keyboard("{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}");
    expect(onMoveRow).not.toHaveBeenCalled();
    expect(screen.getAllByRole("button", { name: /^This view is sorted/ })).toHaveLength(3);
  });
  it("sorts, moves and widens a column from its menu", async () => {
    const { user, onLookChange, onMoveColumn, onWiden } = open();
    const press = async (name: string) => {
      await user.click(button("Planned"));
      await user.click(await item(name));
    };
    await press("Sort down");
    expect(onLookChange).toHaveBeenCalledWith("main", { sort: [{ column: "planned", down: true }] });
    await press("Move left");
    expect(onMoveColumn).toHaveBeenCalledWith("planned", "group");
    await press("Wider");
    expect(onWiden).toHaveBeenCalledWith("planned", 180);
  });
  it("adds a filter for the open view", async () => {
    const { user, onLookChange } = open();
    await user.click(button("Filter"));
    await user.click(await screen.findByRole("button", { name: "Add a filter" }));
    expect(onLookChange).toHaveBeenCalledWith("main", {
      filters: [{ id: "f1", column: "group", how: "is" }],
    });
  });
  it("only shows a table that can't be changed", () => {
    const { container } = open({}, { acts: undefined });
    expect(screen.queryByRole("button", { name: "New row" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Planned" })).toBeNull();
    expect(container.querySelector("[data-handle], [data-edge]")).toBeNull();
    expect(button("Filter")).toBeTruthy();
  });
  it("says when nothing matches, and shows everything again", async () => {
    const { user, onShowAll } = open({}, { rows: [] });
    expect(screen.getByText("No rows match.")).toBeTruthy();
    await user.click(button("Show all rows"));
    expect(onShowAll).toHaveBeenCalledOnce();
  });
  it("takes a card to another lane with the keyboard", async () => {
    const { user, onCell, onOpen } = open({ kind: "board", group: "group" });
    const card = button("Banner ads");
    act(() => card.focus());
    await user.keyboard(" ");
    expect(screen.getByRole("status").textContent).toContain("Picked up Banner ads");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("status").textContent).toContain("In Kitchen");
    await user.keyboard(" ");
    expect(onCell).toHaveBeenCalledWith("a", "group", "hall");
    expect(onOpen).not.toHaveBeenCalled();
  });
  it("puts a card down among others, or back with Escape", async () => {
    const { user, onMoveRow, onCell } = open({ kind: "board", group: "group" });
    act(() => button("Banner ads").focus());
    await user.keyboard(" {ArrowDown}{Escape}");
    expect(onMoveRow).not.toHaveBeenCalled();
    await user.keyboard(" {ArrowDown} ");
    expect(onMoveRow).toHaveBeenCalledWith("a", { after: "c" });
    expect(onCell).not.toHaveBeenCalled();
  });
  it("offers the column that a view needs", async () => {
    const { user, onAddColumn } = open({ kind: "calendar" });
    await user.click(button("Add one"));
    expect(onAddColumn).toHaveBeenCalledWith("date");
  });
  it("is a list on a phone, where a row opens", async () => {
    const { user, onOpen } = open({}, { narrow: true });
    expect(screen.queryByRole("table")).toBeNull();
    await user.click(button(/^Banner ads/));
    expect(onOpen).toHaveBeenCalledWith("a");
  });
  it("types a new name for a column over the old one", async () => {
    function Named() {
      const [name, setName] = useState("Planned");
      return (
        <DatabaseTable
          title="Budget"
          columns={columns.map((c) => (c.id === "planned" ? { ...c, name } : c))}
          rows={rows}
          looks={[look()]}
          look="main"
          find=""
          people={[]}
          numbers={{ read: Number, write: String, plain: String }}
          onLook={() => {}}
          onLookChange={() => {}}
          onFind={() => {}}
          onShowAll={() => {}}
          onOpen={() => {}}
          acts={
            { onColumn: (_: string, change: { name?: string }) => setName(change.name ?? "") } as TableActs
          }
        />
      );
    }
    const { user } = show(<Named />);
    await user.click(button("Planned"));
    await user.click(await item("Rename"));
    const field = await screen.findByRole("textbox", { name: "Name" });
    await waitFor(() => expect(document.activeElement).toBe(field));
    await user.clear(field);
    await user.type(field, "Budgeted{Enter}");
    expect(button("Budgeted")).toBeTruthy();
  });
});
