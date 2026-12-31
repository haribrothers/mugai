import { type ComponentProps, useSyncExternalStore } from "react";
import { tv } from "#lib/tv";
import { useWords } from "#lib/words";

export const kbdStyles = tv({
  slots: {
    // A shortcut keeps the order it is pressed in (Ctrl then K), right to left as well.
    root: "inline-flex items-center gap-1 align-middle font-sans [direction:ltr]",
    key: "inline-flex h-5 min-w-5 items-center justify-center rounded-xs border border-input bg-muted px-1 font-medium font-mono text-[0.6875rem] text-muted-foreground leading-none",
  },
});

export interface KbdProps extends Omit<ComponentProps<"kbd">, "children"> {
  /**
   * The keys, in order: `["mod", "K"]`. `mod` is ⌘ on Apple devices and Ctrl elsewhere; `shift`,
   * `alt`, `ctrl`, `enter`, `esc`, `tab`, `backspace`, `space` and the arrows get their symbol or
   * name; anything else shows as written. "then" between two keys says that one comes after the other.
   */
  keys: string[];
}

/** How a key shows, and how a screen reader says it, on Apple devices and elsewhere. */
const named: Record<string, { mac: string; other: string; spoken?: string; macSpoken?: string }> = {
  mod: { mac: "⌘", other: "Ctrl", macSpoken: "Command", spoken: "Control" },
  cmd: { mac: "⌘", other: "Win", macSpoken: "Command", spoken: "Windows" },
  meta: { mac: "⌘", other: "Win", macSpoken: "Command", spoken: "Windows" },
  ctrl: { mac: "⌃", other: "Ctrl", spoken: "Control" },
  control: { mac: "⌃", other: "Ctrl", spoken: "Control" },
  alt: { mac: "⌥", other: "Alt", macSpoken: "Option", spoken: "Alt" },
  option: { mac: "⌥", other: "Alt", macSpoken: "Option", spoken: "Alt" },
  shift: { mac: "⇧", other: "Shift", spoken: "Shift" },
  enter: { mac: "↵", other: "Enter", spoken: "Enter" },
  return: { mac: "↵", other: "Enter", spoken: "Enter" },
  esc: { mac: "Esc", other: "Esc", spoken: "Escape" },
  escape: { mac: "Esc", other: "Esc", spoken: "Escape" },
  tab: { mac: "⇥", other: "Tab", spoken: "Tab" },
  backspace: { mac: "⌫", other: "⌫", spoken: "Backspace" },
  delete: { mac: "⌦", other: "Del", spoken: "Delete" },
  space: { mac: "Space", other: "Space", spoken: "Space" },
  up: { mac: "↑", other: "↑", spoken: "Up arrow" },
  down: { mac: "↓", other: "↓", spoken: "Down arrow" },
  left: { mac: "←", other: "←", spoken: "Left arrow" },
  right: { mac: "→", other: "→", spoken: "Right arrow" },
};

/** The text a key shows, and the words a screen reader hears when they differ. */
export function keyLabel(key: string, mac: boolean): { shown: string; spoken?: string } {
  const entry = named[key.toLowerCase()];
  if (!entry) return { shown: key.length === 1 ? key.toUpperCase() : key };
  const shown = mac ? entry.mac : entry.other;
  const spoken = (mac ? entry.macSpoken : undefined) ?? entry.spoken;
  return { shown, spoken: spoken && spoken !== shown ? spoken : undefined };
}

/** Apple platforms show ⌘ and the other Mac symbols. */
export function isApplePlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    "";
  return /mac|iphone|ipad|ipod/i.test(platform);
}

const styles = kbdStyles();
const noSubscription = () => () => {};

/**
 * Shows a key or a shortcut, one box per key. `mod` reads ⌘ on Apple devices and Ctrl elsewhere;
 * the server renders the Ctrl form and the browser switches after hydration.
 */
export function Kbd({ keys, className, ...props }: KbdProps) {
  const mac = useSyncExternalStore(noSubscription, isApplePlatform, () => false);
  const words = useWords();
  return (
    <kbd data-slot="kbd" className={styles.root({ className })} {...props}>
      {keys.map((key, index) => {
        if (key === "then")
          return (
            <span key={`${index}-then`} className="px-0.5 font-normal text-tiny">
              {words.keyThen}
            </span>
          );
        const { shown, spoken } = keyLabel(key, mac);
        return (
          <kbd key={`${index}-${key}`} data-slot="kbd-key" className={styles.key()}>
            {spoken ? (
              <>
                <span aria-hidden="true">{shown}</span>
                <span className="sr-only">{spoken}</span>
              </>
            ) : (
              shown
            )}
          </kbd>
        );
      })}
    </kbd>
  );
}
