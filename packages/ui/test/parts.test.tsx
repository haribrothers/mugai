import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Copyable,
  CoverPicker,
  EmptyState,
  Field,
  FolderMark,
  Glyph,
  Head,
  IconButton,
  IconPicker,
  ItemMark,
  ItemPicker,
  type ItemPickerProps,
  LabelPill,
  Loading,
  MessagePage,
  Notice,
  PageTab,
  PassInput,
  Pill,
  PriorityMark,
  RolePicker,
  SecretMark,
  Select,
  SettingsLine,
  SettingsReadOnly,
  SettingsSwitch,
  SettingsTitle,
  SignInButton,
  StateMark,
  Toaster,
} from "../src";
import { show } from "./show";

describe("ItemPicker", () => {
  const items = [
    { id: "a", type: "page", name: "Caching decision" },
    { id: "b", type: "canvas", name: "Order architecture" },
    { id: "c", type: "pad", name: "Kitchen costs", end: "today" },
  ] as const;
  const open = (more: Partial<ItemPickerProps> = {}) => {
    const onPick = vi.fn();
    const onOpenChange = vi.fn();
    const { user } = show(
      <ItemPicker
        open
        onOpenChange={onOpenChange}
        onPick={onPick}
        title="Connect to…"
        items={items}
        {...more}
      />,
    );
    return { user, onPick, onOpenChange, field: screen.getByRole("combobox", { name: "Connect to…" }) };
  };
  it("moves with the arrows, stops at the ends and picks with Enter", async () => {
    const { user, onPick, onOpenChange, field } = open();
    await waitFor(() => expect(document.activeElement).toBe(field));
    await user.keyboard("{ArrowUp}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(screen.getByRole("option", { selected: true }).textContent).toContain("Kitchen costs");
    expect(field.getAttribute("aria-activedescendant")).toBe(
      screen.getByRole("option", { selected: true }).id,
    );
    await user.keyboard("{Enter}");
    expect(onPick).toHaveBeenCalledWith("c");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
  it("finds by name and says when nothing fits", async () => {
    const { user, field } = open();
    await user.type(field, "ORDER");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await user.type(field, "zz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    screen.getByText(/ORDERzz/);
  });
  it("stays open with the reason when a thing can't be picked", async () => {
    const { user, onPick } = open({ refuse: () => "It is already connected." });
    await user.keyboard("{Enter}");
    expect(screen.getByRole("alert").textContent).toBe("It is already connected.");
    expect(onPick).not.toHaveBeenCalled();
  });
  it("hands the search over when it is asked to", async () => {
    const onSearch = vi.fn();
    const { user, field } = open({ onSearch });
    await user.type(field, "x");
    expect(onSearch).toHaveBeenLastCalledWith("x");
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });
  it("offers to make the first one", async () => {
    const make = vi.fn();
    const { user } = open({ items: [], none: { name: "New canvas", make } });
    await user.click(screen.getByRole("button", { name: "New canvas" }));
    expect(make).toHaveBeenCalledOnce();
  });
});

describe("IconPicker", () => {
  it("finds an emoji, keeps it among the last used and closes", async () => {
    const onPick = vi.fn();
    const onRecent = vi.fn();
    const { user } = show(
      <IconPicker onPick={onPick} recent={["🪔", "🍲"]} onRecent={onRecent}>
        <button type="button">Icon</button>
      </IconPicker>,
    );
    await user.click(screen.getByRole("button", { name: "Icon" }));
    await user.type(await screen.findByRole("textbox"), "pot of food");
    await user.click(screen.getAllByRole("button", { name: /pot of food/ })[0] as HTMLElement);
    expect(onPick).toHaveBeenCalledWith("🍲");
    expect(onRecent).toHaveBeenCalledWith(["🍲", "🪔"]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
  it("changes tabs with the arrows, and a new colour leaves it open", async () => {
    const onPick = vi.fn();
    const { user } = show(
      <IconPicker value="i:rocket:green" onPick={onPick} onRemove={() => {}}>
        <button type="button">Icon</button>
      </IconPicker>,
    );
    await user.click(screen.getByRole("button", { name: "Icon" }));
    const drawn = await screen.findByRole("tab", { selected: true });
    await user.click(screen.getByRole("button", { name: "Blue" }));
    expect(onPick).toHaveBeenCalledWith("i:rocket:blue");
    drawn.focus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { selected: true })).not.toBe(drawn);
    expect(document.activeElement).toBe(screen.getByRole("tab", { selected: true }));
  });
});

describe("CoverPicker", () => {
  const open = async () => {
    const onChange = vi.fn();
    const keep = vi.fn(async () => "file:1");
    const { user } = show(
      <>
        <CoverPicker cover={{ kind: "hills", value: "green", seed: 3 }} onChange={onChange} keep={keep}>
          <button type="button">Cover</button>
        </CoverPicker>
        <Toaster />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Cover" }));
    await screen.findByRole("dialog", { name: "Cover" });
    return { user, onChange, keep };
  };
  it("changes the colours and keeps the place", async () => {
    const { user, onChange } = await open();
    await user.click(screen.getByRole("button", { name: "Marigold" }));
    expect(onChange).toHaveBeenCalledWith({ kind: "hills", value: expect.any(String), seed: 3 });
  });
  it("takes a picture, but not one over 6 MB", async () => {
    const { user, onChange, keep } = await open();
    await user.click(screen.getByRole("button", { name: "Upload" }));
    const field = document.querySelector('input[type="file"]') as HTMLInputElement;
    const big = new File(["x"], "big.png", { type: "image/png" });
    Object.defineProperty(big, "size", { value: 6_000_001 });
    fireEvent.change(field, { target: { files: [big] } });
    await screen.findAllByText(/6 MB/);
    expect(keep).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { files: [new File(["x"], "a.png", { type: "image/png" })] } });
    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ kind: "image", value: "file:1", y: 50 }));
  });
});

it("Select picks by its values", async () => {
  const pick = vi.fn();
  const { user } = show(
    <Select
      label="Lead"
      value="a"
      onChange={pick}
      options={[
        ["a", "Asha"],
        ["r", "Ravi"],
      ]}
    />,
  );
  await user.selectOptions(screen.getByRole("combobox", { name: "Lead" }), "Ravi");
  expect(pick).toHaveBeenCalledWith("r");
});

it("RolePicker offers the roles that may be given, and only the word when it is off", async () => {
  const pick = vi.fn();
  const { user, rerender } = show(
    <RolePicker label="What Ravi is" value="viewer" options={["admin", "viewer"]} onChange={pick} />,
  );
  await user.click(screen.getByRole("button", { name: /What Ravi is/ }));
  expect(await screen.findAllByRole("menuitem")).toHaveLength(2);
  await user.click(screen.getByRole("menuitem", { name: /^Admin/ }));
  expect(pick).toHaveBeenCalledWith("admin");
  rerender(<RolePicker label="What Ravi is" value="viewer" options={[]} onChange={pick} disabled />);
  expect(screen.queryByRole("button")).toBeNull();
});

it("Copyable copies, says so, and forgets it again", async () => {
  vi.useFakeTimers();
  try {
    const copy = vi.fn();
    show(<Copyable label="Address" text="https://mugai.example" onCopy={copy} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy address" })));
    expect(copy).toHaveBeenCalledWith("https://mugai.example");
    expect(screen.getByRole("status").textContent).toBe("Copied");
    act(() => vi.advanceTimersByTime(2100));
    expect(screen.getByRole("status").textContent).toBe("");
  } finally {
    vi.useRealTimers();
  }
});

it("Copyable says when copying failed, and selects the text", async () => {
  show(
    <Copyable label="Address" text="https://mugai.example" onCopy={() => Promise.reject(new Error("no"))} />,
  );
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy address" })));
  expect(screen.getByRole("status").textContent).toContain("Couldn't copy");
  expect(String(getSelection())).toBe("https://mugai.example");
});

describe("Field", () => {
  it("ties the name and the note to the field, and says at once what is wrong", async () => {
    function Own() {
      const [value, setValue] = useState("");
      return (
        <Field name="Password" note="At least 12 letters." bad>
          {(id, note) => (
            <PassInput
              id={id}
              describedBy={note}
              autoComplete="new-password"
              value={value}
              onChange={setValue}
              bad
            />
          )}
        </Field>
      );
    }
    const { user } = show(<Own />);
    const field = screen.getByLabelText("Password");
    await user.type(field, "abc");
    expect(field).toHaveProperty("value", "abc");
    const note = screen.getByRole("alert");
    expect(field.getAttribute("aria-describedby")).toBe(note.id);
  });
});

describe("Settings", () => {
  it("a switch can't be changed where everything is read only", () => {
    const change = vi.fn();
    show(
      <SettingsReadOnly value={true}>
        <SettingsTitle name="Issues" note="How issues work." />
        <SettingsLine name="Use cycles" note="Two weeks each">
          <SettingsSwitch aria-label="Use cycles" onCheckedChange={change} />
        </SettingsLine>
      </SettingsReadOnly>,
    );
    fireEvent.click(screen.getByRole("switch", { name: "Use cycles" }));
    expect(change).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Issues" })).toBeTruthy();
  });
});

it("SignInButton names its service", async () => {
  const go = vi.fn();
  const { user } = show(
    <SignInButton id="github" onClick={go}>
      GitHub
    </SignInButton>,
  );
  await user.click(screen.getByRole("button", { name: /GitHub/ }));
  expect(go).toHaveBeenCalledOnce();
});

it("buttons that are on say so", () => {
  show(
    <>
      <IconButton label="Bold" active>
        B
      </IconButton>
      <PageTab on={false}>Board</PageTab>
    </>,
  );
  expect(screen.getByRole("button", { name: "Bold" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("button", { name: "Board" }).getAttribute("aria-pressed")).toBe("false");
});

it("messages have the right role and heading", async () => {
  show(
    <>
      <Notice role="status">Two pictures are too large.</Notice>
      <MessagePage role="alert" title="This link has ended" words="Ask for a new one." />
      <Head title="Library" note="12 things" />
      <EmptyState title="No pages yet">Make the first one.</EmptyState>
      <Loading />
    </>,
  );
  // The spinner waits a moment, so something quick never shows it.
  expect(screen.getAllByRole("status")).toHaveLength(1);
  await waitFor(() => expect(screen.getAllByRole("status")).toHaveLength(2));
  expect(screen.getByRole("alert").textContent).toContain("Ask for a new one.");
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([
    "This link has ended",
    "Library",
  ]);
});

it("marks are pictures beside words, so they are never read out", () => {
  const { container } = show(
    <>
      <StateMark state={{ id: "d", name: "Doing", group: "started", color: "blue" }} part={0.5} />
      <PriorityMark priority={1} />
      <FolderMark color="blue" />
      <ItemMark item={{ type: "page" }} />
      <SecretMark kind="login" />
      <Glyph icon="i:rocket:green" />
      <Pill>Beta</Pill>
      <LabelPill name="Bug" color="red" />
    </>,
  );
  for (const mark of container.querySelectorAll("svg"))
    expect(mark.closest('[aria-hidden="true"]'), mark.outerHTML.slice(0, 120)).toBeTruthy();
  expect(container.textContent).toBe("BetaBug");
});
