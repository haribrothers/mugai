import { type KeyboardEvent, useCallback, useRef } from "react";

/** Left and Right move between tabs, Home and End go to the first and the last. Moving there opens the tab, as a click does. Goes on the tablist. */
export function tabKeys(e: KeyboardEvent<HTMLElement>) {
  const here = (e.target as HTMLElement).closest<HTMLElement>('[role="tab"]');
  if (!here) return;
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')];
  const at = all.indexOf(here);
  const count = all.length;
  const to = { ArrowRight: (at + 1) % count, ArrowLeft: (at - 1 + count) % count, Home: 0, End: count - 1 }[
    e.key
  ];
  if (to === undefined) return;
  e.preventDefault();
  all[to]?.focus();
  all[to]?.click();
}

/** What has the focus now. For a line in a menu, the button that opened the menu, because the line is about to go. */
function focused(): HTMLElement | null {
  let el = document.activeElement as HTMLElement | null;
  for (let n = 0; n < 4; n++) {
    const menu = el?.closest('[role="menu"]');
    if (!menu) break;
    el = document.getElementById(menu.getAttribute("aria-labelledby") ?? "");
  }
  return el && el !== document.body ? el : null;
}

/**
 * Where the focus goes back to when a dialog closes: whatever had it when the dialog opened. A field with autoFocus
 * takes the focus before Base UI looks for that, so this looks while the opening is drawn. If the focus has already
 * moved on, to a page that opened, it is left there.
 */
export function useOpener(open: boolean) {
  const was = useRef(false);
  const from = useRef<HTMLElement | null>(null);
  if (open && !was.current) from.current = focused();
  was.current = open;
  return useCallback(() => {
    const now = document.activeElement;
    if (now && now !== document.body && !now.closest('[role="dialog"], [role="alertdialog"]')) return false;
    return from.current?.isConnected ? from.current : true;
  }, []);
}

/** Enter in a dialog's field may close the dialog. The focus is then on the button that opened it while the key is still down, and would press it again. A field in a form keeps its Enter. */
export function spendEnter(e: KeyboardEvent<HTMLElement>) {
  const el = e.target as HTMLElement;
  if (e.key === "Enter" && el.matches("input") && !el.closest("form")) e.preventDefault();
}
