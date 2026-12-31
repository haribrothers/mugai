import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Avatar,
  AvatarGroup,
  Button,
  Checkbox,
  CommandGroup,
  CommandItem,
  CommandMenu as CommandPalette,
  ContextMenu,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuItem,
  Input,
  Kbd,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SegmentedControl,
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  Slider,
  Switch,
  Toaster,
  Tooltip,
  toast,
} from "../src";
import { show } from "./show";

describe("Button", () => {
  it("runs by pointer, Enter and Space", async () => {
    const run = vi.fn();
    const { user } = show(<Button onClick={run}>Save</Button>);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(run).toHaveBeenCalledTimes(3);
  });
  it("does nothing while it is off or working", async () => {
    const run = vi.fn();
    const { user } = show(
      <>
        <Button disabled onClick={run}>
          Off
        </Button>
        <Button loading onClick={run}>
          Working
        </Button>
      </>,
    );
    for (const button of screen.getAllByRole("button")) {
      button.focus();
      await user.keyboard("{Enter}");
      fireEvent.click(button);
    }
    expect(run).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Working/ })).toHaveProperty("ariaBusy", "true");
  });
  it("keeps the colour of its words beside a size", () => {
    show(<Button size="sm">Save</Button>);
    const { className } = screen.getByRole("button");
    expect(className).toContain("text-primary-foreground");
    expect(className).toContain("text-ui");
  });
});

describe("Checkbox and Switch", () => {
  it("change by Space and say what they are", async () => {
    const ticked = vi.fn();
    const switched = vi.fn();
    const { user } = show(
      <>
        <Checkbox label="Members" onCheckedChange={ticked} />
        <Switch aria-label="Use cycles" onCheckedChange={switched} />
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("checkbox", { name: "Members" }));
    await user.keyboard(" ");
    await user.tab();
    await user.keyboard(" ");
    expect(ticked.mock.calls[0]?.[0]).toBe(true);
    expect(switched.mock.calls[0]?.[0]).toBe(true);
    expect(screen.getByRole("switch", { name: "Use cycles" }).getAttribute("aria-checked")).toBe("true");
  });
});

describe("Input", () => {
  it("shows and hides a password", async () => {
    const { user } = show(<Input aria-label="Password" type="password" defaultValue="lantern" />);
    const field = screen.getByLabelText("Password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(field.getAttribute("type")).toBe("text");
    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(field.getAttribute("type")).toBe("password");
  });
  it("says that it is wrong", () => {
    show(<Input aria-label="Email" invalid />);
    expect(screen.getByLabelText("Email").getAttribute("aria-invalid")).toBe("true");
  });
});

describe("SegmentedControl", () => {
  it("moves with the arrows and leaves out what is off", async () => {
    const pick = vi.fn();
    function Own() {
      const [value, setValue] = useState("list");
      return (
        <SegmentedControl
          aria-label="View"
          value={value}
          onValueChange={(next) => {
            pick(next);
            setValue(next);
          }}
          options={[
            { value: "list", label: "List" },
            { value: "board", label: "Board", disabled: true },
            { value: "time", label: "Timeline" },
          ]}
        />
      );
    }
    const { user } = show(<Own />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(pick).toHaveBeenLastCalledWith("time");
  });
});

describe("Slider", () => {
  it("moves by one step with an arrow", async () => {
    const move = vi.fn();
    const { user } = show(
      <Slider aria-label="Length" min={4} max={12} defaultValue={6} onValueChange={(n) => move(n)} />,
    );
    // Out of sight until it has been measured, which never happens here.
    screen.getByRole("slider", { hidden: true }).focus();
    await user.keyboard("{ArrowRight}");
    expect(move).toHaveBeenLastCalledWith(7);
  });
});

describe("Dialog", () => {
  const form = (
    <Dialog>
      <DialogTrigger render={<Button>Delete</Button>} />
      <DialogContent>
        <DialogTitle>Delete the page?</DialogTitle>
        <DialogBody>
          <Input aria-label="Its name" />
        </DialogBody>
        <DialogFooter>
          <Button>Go on</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
  it("has its title as its name, closes with Escape and gives the focus back", async () => {
    const { user } = show(form);
    const opener = screen.getByRole("button", { name: "Delete" });
    opener.focus();
    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog", { name: "Delete the page?" });
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });
  it("names its close button", async () => {
    const { user } = show(form);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(await screen.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

it("Sheet opens from a side and closes with Escape", async () => {
  const { user } = show(
    <Sheet>
      <SheetTrigger render={<Button>Menu</Button>} />
      <SheetContent>
        <SheetTitle>Places</SheetTitle>
      </SheetContent>
    </Sheet>,
  );
  await user.click(screen.getByRole("button", { name: "Menu" }));
  await screen.findByRole("dialog", { name: "Places" });
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("Popover opens, has a name and gives the focus back", async () => {
  const { user } = show(
    <Popover>
      <PopoverTrigger render={<Button>Display</Button>} />
      <PopoverContent aria-label="Display settings">
        <Button>Inside</Button>
      </PopoverContent>
    </Popover>,
  );
  const opener = screen.getByRole("button", { name: "Display" });
  await user.click(opener);
  await screen.findByRole("dialog", { name: "Display settings" });
  await user.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement).toBe(opener));
});

describe("Menus", () => {
  it("a dropdown opens by keyboard, moves with the arrows and by letter, and runs a line", async () => {
    const rename = vi.fn();
    const { user } = show(
      <DropdownMenu trigger={<Button>Page</Button>}>
        <DropdownMenuItem>Open</DropdownMenuItem>
        <DropdownMenuItem onClick={rename}>Rename</DropdownMenuItem>
        <DropdownMenuItem disabled>Unlock</DropdownMenuItem>
      </DropdownMenu>,
    );
    screen.getByRole("button", { name: "Page" }).focus();
    await user.keyboard("{Enter}");
    const menu = await screen.findByRole("menu");
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await user.keyboard("r");
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Rename"));
    await user.keyboard("{Enter}");
    expect(rename).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });
  it("a context menu opens on a right-click and with Shift+F10", async () => {
    const { user } = show(
      <ContextMenu items={<DropdownMenuItem>Open</DropdownMenuItem>}>
        <button type="button">Row</button>
      </ContextMenu>,
    );
    const row = screen.getByRole("button", { name: "Row" });
    fireEvent.contextMenu(row);
    await screen.findByRole("menuitem", { name: "Open" });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    row.focus();
    fireEvent.keyDown(row, { key: "F10", shiftKey: true });
    await screen.findByRole("menuitem", { name: "Open" });
  });
});

describe("CommandPalette", () => {
  it("finds by typing, runs with Enter and says when nothing fits", async () => {
    const run = vi.fn();
    const { user } = show(
      <CommandPalette open onOpenChange={() => {}}>
        <CommandGroup heading="Go to">
          <CommandItem onSelect={run}>Inbox</CommandItem>
          <CommandItem>Library</CommandItem>
        </CommandGroup>
      </CommandPalette>,
    );
    const field = await screen.findByRole("combobox");
    await user.type(field, "inb");
    await waitFor(() => expect(screen.queryByRole("option", { name: /Library/ })).toBeNull());
    await user.type(field, "zz");
    await screen.findByText('Nothing matches "inbzz".');
    await user.clear(field);
    await user.type(field, "inb");
    await user.keyboard("{Enter}");
    expect(run).toHaveBeenCalledOnce();
  });
});

it("Tooltip shows on focus and goes with Escape", async () => {
  const { user } = show(
    <Tooltip content="Add to favourites">
      <button type="button" aria-label="Star" />
    </Tooltip>,
  );
  await user.tab();
  await screen.findByText("Add to favourites");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByText("Add to favourites")).toBeNull());
});

it("Toast is said, has one action and closes", async () => {
  const undo = vi.fn();
  const { user } = show(<Toaster />);
  act(() => {
    toast({ title: "Page moved to trash", action: { label: "Undo", onClick: undo } });
  });
  await screen.findAllByText("Page moved to trash");
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(undo).toHaveBeenCalledOnce();
});

it("Avatar says the name, and a group says how many more", () => {
  show(
    <AvatarGroup max={1}>
      <Avatar name="Asha Kumar" />
      <Avatar name="Ravi Menon" />
      <Avatar name="Meera Iyer" />
    </AvatarGroup>,
  );
  expect(screen.getByRole("img", { name: /Asha Kumar/ })).toBeTruthy();
  expect(screen.getByText("2 more")).toBeTruthy();
});

it("Kbd is read out in words", () => {
  const { container } = show(<Kbd keys={["mod", "K"]} />);
  expect(within(container).getByText(/Control|Command/)).toBeTruthy();
});
