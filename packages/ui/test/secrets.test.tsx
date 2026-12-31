import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CodeInput,
  type MadePassword,
  OneTimeCode,
  PasswordGenerator,
  type PasswordRecipe,
  PasswordStrength,
  SecretValue,
} from "../src";
import { show } from "./show";

afterEach(() => vi.useRealTimers());

describe("CodeInput", () => {
  const open = () => {
    const done = vi.fn();
    function Own() {
      const [value, setValue] = useState("");
      return <CodeInput label="Code from your email" value={value} onChange={setValue} onDone={done} />;
    }
    return { ...show(<Own />), done };
  };
  it("has the focus, takes only digits and goes on once after the sixth", async () => {
    const { user, done } = open();
    const field = screen.getByLabelText("Code from your email");
    expect(document.activeElement).toBe(field);
    await user.keyboard("4a2-8193");
    expect(field).toHaveProperty("value", "428193");
    expect(done).toHaveBeenCalledExactlyOnceWith("428193");
  });
  it("takes a pasted code with spaces", async () => {
    const { user, done } = open();
    await user.paste("428 193");
    expect(done).toHaveBeenCalledExactlyOnceWith("428193");
  });
});

describe("SecretValue", () => {
  it("never holds a hidden value before it is asked for", async () => {
    const copy = vi.fn();
    function Own() {
      const [seen, setSeen] = useState(false);
      return (
        <SecretValue
          label="Password"
          hidden
          value={seen ? "lantern-93" : undefined}
          onShow={setSeen}
          onCopy={copy}
        />
      );
    }
    const { user, container } = show(<Own />);
    expect(container.innerHTML).not.toContain("lantern");
    await user.click(screen.getAllByRole("button", { name: "Copy Password" })[0] as HTMLElement);
    expect(copy).toHaveBeenCalledOnce();
    expect(container.textContent).not.toContain("lantern-93");
    await user.click(screen.getByRole("button", { name: "Show Password" }));
    expect(container.textContent).toContain("lantern-93");
    await user.click(screen.getByRole("button", { name: "Hide Password" }));
    expect(container.textContent).not.toContain("lantern-93");
  });
  it("says when there is nothing", () => {
    show(<SecretValue label="Alarm" empty hidden onCopy={() => {}} />);
    expect(screen.queryByRole("button")).toBeNull();
    screen.getByText("Empty");
  });
});

describe("OneTimeCode", () => {
  it("counts down, asks for the next code when this one ends, and copies it without the space", async () => {
    vi.useFakeTimers();
    const copy = vi.fn();
    const read = vi
      .fn<() => Promise<{ code: string; ends: number } | null>>()
      .mockImplementationOnce(async () => ({ code: "428193", ends: Date.now() + 3000 }))
      .mockImplementation(async () => ({ code: "771204", ends: Date.now() + 30_000 }));
    show(<OneTimeCode read={read} onCopy={copy} />);
    await act(() => vi.advanceTimersByTimeAsync(0));
    screen.getByText("428 193");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(read).toHaveBeenCalledOnce();
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(read).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByText("771 204"));
    expect(copy).toHaveBeenCalledWith("771204");
  });
  it("asks again when the answer had already ended", async () => {
    vi.useFakeTimers();
    const read = vi
      .fn<() => Promise<{ code: string; ends: number } | null>>()
      .mockImplementationOnce(async () => ({ code: "111111", ends: Date.now() - 1 }))
      .mockImplementation(async () => ({ code: "222222", ends: Date.now() + 30_000 }));
    show(<OneTimeCode read={read} onCopy={() => {}} />);
    await act(() => vi.advanceTimersByTimeAsync(1100));
    screen.getByText("222 222");
  });
  it("says that a setup key can't be read", async () => {
    show(<OneTimeCode read={async () => null} onCopy={() => {}} />);
    await screen.findByText(/can't be read/);
  });
});

describe("PasswordGenerator", () => {
  it("asks for a new one at every change, and only the last answer counts", async () => {
    const slow: ((made: MadePassword) => void)[] = [];
    const make = vi.fn((_: PasswordRecipe) => new Promise<MadePassword>((answer) => slow.push(answer)));
    const use = vi.fn();
    const { user } = show(<PasswordGenerator make={make} onUse={use} />);
    await user.click(screen.getByRole("button", { name: "Make a password" }));
    const take = await screen.findByRole("button", { name: "Use this one" });
    expect(take).toHaveProperty("disabled", true);
    await user.click(screen.getByRole("switch", { name: "Symbols" }));
    expect(make.mock.lastCall?.[0].symbols).toBe(false);
    await act(async () => {
      slow[1]?.({ value: "second", level: 3 });
      slow[0]?.({ value: "first", level: 3 });
    });
    await user.click(take);
    expect(use).toHaveBeenCalledExactlyOnceWith("second");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

it("PasswordStrength says it in a word", () => {
  const { container, rerender } = show(<PasswordStrength level={1} />);
  expect(container.textContent).toBe("Weak");
  rerender(<PasswordStrength level={4} />);
  expect(container.textContent).toBe("Strong");
  rerender(<PasswordStrength level={0} />);
  expect(container.textContent).toBe("");
});
