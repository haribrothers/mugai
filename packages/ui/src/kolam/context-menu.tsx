import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import { useDirection } from "@base-ui/react/direction-provider";
import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { tv } from "#lib/tv";
import {
  dropdownMenuStyles,
  MenuContainerContext,
  MenuKindContext,
} from "#ui/dropdown-menu";

/** Whether motion is reduced for an element: `data-reduced-motion` on it or an ancestor, else the system. */
const glideReduced = (element: Element): boolean => {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
};

/** --highlight-glide-duration on an element, in ms; 0 when it isn't set. */
const glideTime = (element: Element): number => {
  const value = getComputedStyle(element).getPropertyValue("--highlight-glide-duration").trim();
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return 0;
  return value.endsWith("ms") ? number : number * 1000;
};

/**
 * A ref for the element that holds a list's items. While --highlight-glide-duration is above 0 ms
 * it draws one highlight behind the highlighted item and glides it to the next, fading it in when
 * an item is first highlighted and out when none is. The element gets `data-glide` while it does,
 * so its items drop their own highlight. Returns the clean-up React runs when the element goes.
 */
const highlightGlide = (container: HTMLElement | null): (() => void) | undefined => {
  if (!container || typeof MutationObserver === "undefined") return undefined;
  const glide = document.createElement("span");
  glide.setAttribute("aria-hidden", "true");
  glide.setAttribute("data-slot", "highlight-glide");
  Object.assign(glide.style, {
    position: "absolute",
    zIndex: "-1",
    insetInline: "0",
    top: "0",
    pointerEvents: "none",
    borderRadius: "var(--radius-badge)",
    background: "var(--hover)",
    opacity: "0",
  });
  let shown: HTMLElement | null = null;
  const place = () => {
    const time = glideTime(container);
    const item = container.querySelector<HTMLElement>("[data-highlighted]");
    if (time <= 0 || glideReduced(container)) {
      container.removeAttribute("data-glide");
      glide.remove();
      shown = null;
      return;
    }
    if (!glide.isConnected) container.prepend(glide);
    container.setAttribute("data-glide", "");
    if (!item) {
      glide.style.transition = "opacity var(--duration-fast) var(--ease-standard)";
      glide.style.opacity = "0";
      shown = null;
      return;
    }
    const frame = container.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    const y = box.top - frame.top + container.scrollTop - container.clientTop;
    const x = box.left - frame.left - container.clientLeft;
    // The first item highlighted fades in where it is; later ones are glided to.
    glide.style.transition = shown
      ? `translate ${time}ms var(--ease-standard), height ${time}ms var(--ease-standard), opacity var(--duration-fast) var(--ease-standard)`
      : "opacity var(--duration-fast) var(--ease-standard)";
    glide.style.insetInline = "auto";
    glide.style.left = `${x}px`;
    glide.style.width = `${box.width}px`;
    glide.style.translate = `0 ${y}px`;
    glide.style.height = `${box.height}px`;
    glide.style.opacity = "1";
    shown = item;
  };
  const observer = new MutationObserver(place);
  observer.observe(container, {
    attributes: true,
    attributeFilter: ["data-highlighted"],
    subtree: true,
  });
  place();
  return () => {
    observer.disconnect();
    glide.remove();
    container.removeAttribute("data-glide");
  };
};

export const contextMenuStyles = tv({
  slots: {
    area: "[-webkit-touch-callout:none]",
  },
});

export interface ContextMenuProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onContextMenu"> {
  /** The menu's items: the same items a dropdown menu takes. */
  items: ReactNode;
  onOpenChange?: (open: boolean) => void;
  /** Where the menu renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Classes for the area that opens the menu. */
  className?: string;
  /** The area to right-click or long-press. */
  children?: ReactNode;
}

/** How long a touch has to stay down before the menu opens, in milliseconds. */
export const longPressDelay = 500;

/**
 * Shift + F10 and the Menu key open the menu at the focused element, the way a right-click opens
 * it at the pointer: they fire a contextmenu event at the element's lower left corner.
 */
export function openFromKeyboard(event: KeyboardEvent<HTMLElement>) {
  const isMenuKey = event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey);
  if (!isMenuKey || event.defaultPrevented) return;
  event.preventDefault();
  const target = event.target as HTMLElement;
  const box = target.getBoundingClientRect();
  target.dispatchEvent(
    new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: box.left,
      clientY: box.bottom,
      button: 2,
    }),
  );
}

const menu = dropdownMenuStyles();
const styles = contextMenuStyles();

/**
 * The same menu as a dropdown, opened at the pointer by a right-click or a long-press, or at the
 * focused element by Shift + F10 or the Menu key. Every action in it must also be reachable
 * another way.
 */
export function ContextMenu({
  items,
  onOpenChange,
  container,
  className,
  children,
  onKeyDown,
  ...props
}: ContextMenuProps) {
  // Popups render at the end of the page, so they take the reading direction along.
  const direction = useDirection();
  return (
    <BaseContextMenu.Root onOpenChange={(next) => onOpenChange?.(next)}>
      <BaseContextMenu.Trigger
        data-slot="context-menu-area"
        className={styles.area({ className })}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          openFromKeyboard(event);
        }}
        {...props}
      >
        {children}
      </BaseContextMenu.Trigger>
      <BaseContextMenu.Portal container={container ?? undefined}>
        <BaseContextMenu.Positioner collisionPadding={8} className={menu.positioner()}>
          <BaseContextMenu.Popup
            dir={direction}
            data-slot="context-menu-popup"
            ref={highlightGlide}
            className={menu.popup({ class: "max-h-(--available-height)" })}
          >
            <MenuKindContext value="context">
              <MenuContainerContext value={container}>{items}</MenuContainerContext>
            </MenuKindContext>
          </BaseContextMenu.Popup>
        </BaseContextMenu.Positioner>
      </BaseContextMenu.Portal>
    </BaseContextMenu.Root>
  );
}
