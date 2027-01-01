import { useDirection } from "@base-ui/react/direction-provider";
import { Menu } from "@base-ui/react/menu";
import {
  createContext,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useSyncExternalStore,
} from "react";
import { tv } from "#lib/tv";
import { Icon } from "#ui/icon";
import { isApplePlatform, Kbd } from "#ui/kbd";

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

/**
 * The surface every overlay shares (menus, popovers, select and picker popups, dialogs, sheets,
 * toasts): border, fill, shadow and blur from the --overlay-* tokens, which fall back to the
 * surface tokens and then to the Flat values. Corners are set with it, since a few overlays round
 * only some of theirs.
 */
const overlaySurface =
  "border-[length:var(--overlay-border-width,var(--border-width-surface,1px))] border-[color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] bg-[var(--overlay-bg,var(--popover))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--overlay-filter,none)]";

/** An overlay's corners: --overlay-radius, then the overlay radius. */
const overlayRadius = "rounded-[var(--overlay-radius,var(--radius-overlay))]";

/**
 * Popover, menu, select, combobox, tooltip and hover card: fade in from --overlay-enter-scale
 * (94%), growing from the trigger and sliding --overlay-enter-y (4 px) from its side. They leave
 * with a plain fade.
 */
const overlayEnter = [
  "origin-[var(--transform-origin,var(--radix-popper-transform-origin,center))]",
  "transition-[opacity,translate,scale] duration-(--duration-base) ease-enter motion-reduce:duration-(--duration-fast)",
  "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
  "motion-safe:starting:[scale:var(--overlay-enter-scale,0.94)] motion-safe:data-starting-style:[scale:var(--overlay-enter-scale,0.94)]",
  "motion-safe:data-[side=bottom]:starting:[translate:0_calc(-1*var(--overlay-enter-y,4px))] motion-safe:data-[side=bottom]:data-starting-style:[translate:0_calc(-1*var(--overlay-enter-y,4px))]",
  "motion-safe:data-[side=top]:starting:[translate:0_var(--overlay-enter-y,4px)] motion-safe:data-[side=top]:data-starting-style:[translate:0_var(--overlay-enter-y,4px)]",
  "motion-safe:data-[side=left]:starting:[translate:var(--overlay-enter-y,4px)_0] motion-safe:data-[side=left]:data-starting-style:[translate:var(--overlay-enter-y,4px)_0]",
  "motion-safe:data-[side=right]:starting:[translate:calc(-1*var(--overlay-enter-y,4px))_0] motion-safe:data-[side=right]:data-starting-style:[translate:calc(-1*var(--overlay-enter-y,4px))_0]",
].join(" ");

export const dropdownMenuStyles = tv({
  slots: {
    // On the modal layer, so a menu opened from a dialog, sheet or drawer stacks above it.
    positioner: "z-(--z-modal) outline-none",
    // Enters with a fade, growing from --overlay-enter-scale (94 %) and sliding --overlay-enter-y
    // (4 px) away from the trigger; it leaves with a plain fade.
    popup: [
      "z-(--z-modal) flex min-w-45 max-w-(--available-width) flex-col overflow-y-auto overscroll-contain p-1 text-foreground text-sm outline-none data-[glide]:relative data-[glide]:isolate",
      overlayRadius,
      overlaySurface,
      overlayEnter,
    ],
    // Under 640 px a dropdown leaves its trigger and docks to the bottom of the screen as a drawer.
    drawerPositioner:
      "max-sm:fixed! max-sm:inset-x-0! max-sm:top-auto! max-sm:bottom-0! max-sm:transform-none!",
    drawerPopup: [
      "max-sm:w-full! max-sm:min-w-0! max-sm:max-w-none! max-sm:max-h-[70vh]! max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:px-2 max-sm:pt-2 max-sm:pb-[max(--spacing(4),env(safe-area-inset-bottom))]",
      "max-sm:shadow-[shadow:var(--overlay-scrim-shadow,0_0_0_100vmax_var(--scrim))]",
      "max-sm:before:mx-auto max-sm:before:mb-2 max-sm:before:block max-sm:before:h-1 max-sm:before:w-10 max-sm:before:shrink-0 max-sm:before:rounded-full max-sm:before:bg-border",
    ],
    item: [
      "relative flex w-full min-w-0 cursor-default select-none items-center gap-2 rounded-badge px-2 py-1.5 text-start text-sm no-underline outline-none",
      "transition-colors duration-(--duration-fast) ease-standard",
      "data-highlighted:bg-hover in-data-[glide]:data-highlighted:bg-transparent data-disabled:pointer-events-none data-disabled:text-faint-foreground",
      "data-popup-open:bg-hover data-[state=open]:bg-hover",
      "max-sm:min-h-touch-min",
    ],
    destructive: "text-danger-text data-highlighted:text-danger-text",
    checkable: "ps-8",
    indicator:
      "absolute start-2 flex size-icon-sm items-center justify-center text-foreground [&_svg]:size-full",
    icon: "flex size-icon-sm shrink-0 items-center justify-center text-muted-foreground in-data-disabled:text-faint-foreground [&_svg]:size-full",
    destructiveIcon: "text-danger-text",
    label: "min-w-0 flex-1 truncate",
    chevron:
      "ms-auto flex size-icon-sm shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-full",
    shortcut:
      "ms-auto flex shrink-0 items-center ps-4 in-data-disabled:[&_[data-slot=kbd-key]]:text-faint-foreground",
    groupLabel: "px-2 pt-1.5 pb-1 text-muted-foreground text-xs",
    separator: "-mx-1 my-1 h-px shrink-0 bg-border",
    // A submenu always stacks above the menu that opened it, whichever renders first.
    subLayer: "z-[calc(var(--z-modal)+1)]!",
  },
});

/** Which kind of menu the items sit in, so one set of items serves dropdown, context and bar menus. */
export type MenuKind = "dropdown" | "context" | "menubar";
export const MenuKindContext = createContext<MenuKind>("dropdown");

/** Where submenus render: the same place as the menu that opened them. */
export const MenuContainerContext = createContext<HTMLElement | null | undefined>(undefined);

export interface DropdownMenuProps {
  /** The element that opens the menu, such as `<Button variant="outline">Options</Button>`. */
  trigger: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How the menu lines up with its trigger. */
  align?: "start" | "center" | "end";
  /** Which side of the trigger the menu opens on. */
  side?: "top" | "right" | "bottom" | "left";
  /** Where the menu renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /**
   * While open, the page doesn't scroll and a click outside only closes the menu (default true).
   * False leaves the page usable, for a menu shown open as a sample.
   */
  modal?: boolean;
  /** Classes for the menu popup. */
  className?: string;
  /** Items, groups, separators and submenus. */
  children?: ReactNode;
}

export interface DropdownMenuItemProps {
  children: ReactNode;
  /** An icon before the label. */
  icon?: ReactNode;
  /**
   * A keyboard shortcut shown at the end, with keys joined by "+", such as "Mod+D" or "F2". "Mod"
   * shows ⌘ on Apple devices and Ctrl elsewhere.
   */
  shortcut?: string;
  /** Destructive items show in the danger colour; put them last, after a separator. */
  variant?: "default" | "destructive";
  disabled?: boolean;
  /** Turns the item into a link to this address. */
  href?: string;
  /** The text typing matches, when the label is not plain text. */
  label?: string;
  className?: string;
}

export interface DropdownMenuCheckboxItemProps {
  children: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  shortcut?: string;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export interface DropdownMenuRadioGroupProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** A heading shown above the options. */
  label?: ReactNode;
  children: ReactNode;
}

export interface DropdownMenuRadioItemProps {
  value: string;
  children: ReactNode;
  shortcut?: string;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export interface DropdownMenuGroupProps {
  /** A heading shown above the group's items, which also names the group. */
  label?: ReactNode;
  children: ReactNode;
  className?: string;
}

export interface DropdownMenuSubProps {
  /** The text of the item that opens the submenu. */
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  /** Opens the submenu at first, such as in a picture of the open state. */
  defaultOpen?: boolean;
  /** The submenu's items. */
  children: ReactNode;
  className?: string;
}

export interface DropdownMenuSeparatorProps {
  className?: string;
}

const ariaNames: Record<string, [mac: string, other: string]> = {
  mod: ["Meta", "Control"],
  meta: ["Meta", "Meta"],
  cmd: ["Meta", "Meta"],
  ctrl: ["Control", "Control"],
  control: ["Control", "Control"],
  alt: ["Alt", "Alt"],
  option: ["Alt", "Alt"],
  shift: ["Shift", "Shift"],
  backspace: ["Backspace", "Backspace"],
  delete: ["Delete", "Delete"],
  enter: ["Enter", "Enter"],
  escape: ["Escape", "Escape"],
};

/** The keys of a shortcut such as "Mod+Shift+Z", one per key cap: Mod, Shift, Z. */
export function shortcutKeys(shortcut: string): string[] {
  return shortcut.split("+").filter(Boolean);
}

/** The shortcut in `aria-keyshortcuts` form, such as "Meta+D" or "Control+D". */
export function ariaShortcut(shortcut: string, mac: boolean): string {
  return shortcut
    .split("+")
    .filter(Boolean)
    .map((key) => {
      const known = ariaNames[key.toLowerCase()];
      return known ? known[mac ? 0 : 1] : key.length === 1 ? key.toUpperCase() : key;
    })
    .join("+");
}

/**
 * Whether shortcuts are announced with Apple's keys, matching what the key caps show. The server
 * and the first render assume another platform; the browser then switches to its own.
 */
export function useApplePlatform(): boolean {
  return useSyncExternalStore(
    () => () => {},
    isApplePlatform,
    () => false,
  );
}

const styles = dropdownMenuStyles();

/**
 * A list of actions opened from a button. Enter, Space or Down on the trigger opens it with focus
 * on the first item. Under 640 px it opens as a drawer from the bottom.
 */
export function DropdownMenu({
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  align = "start",
  side = "bottom",
  container,
  modal = true,
  className,
  children,
}: DropdownMenuProps) {
  // Popups render at the end of the page, so they take the reading direction along.
  const direction = useDirection();
  return (
    <Menu.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
      modal={modal}
    >
      <Menu.Trigger render={trigger} data-slot="dropdown-menu-trigger" />
      <Menu.Portal container={container ?? undefined}>
        <Menu.Positioner
          side={side}
          align={align}
          sideOffset={4}
          collisionPadding={8}
          className={styles.positioner({ class: styles.drawerPositioner() })}
        >
          <Menu.Popup
            dir={direction}
            data-slot="dropdown-menu-popup"
            ref={highlightGlide}
            className={styles.popup({
              class: [styles.drawerPopup(), "max-h-(--available-height)", className],
            })}
          >
            <MenuKindContext value="dropdown">
              <MenuContainerContext value={container}>{children}</MenuContainerContext>
            </MenuKindContext>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** One action. With `href` it is a link. */
export function DropdownMenuItem({
  children,
  icon,
  shortcut,
  variant = "default",
  disabled,
  href,
  label,
  className,
  onClick,
}: DropdownMenuItemProps & {
  /** Runs when the item is chosen, by pointer or keyboard. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}) {
  const apple = useApplePlatform();
  const destructive = variant === "destructive";
  const itemClass = styles.item({ class: [destructive && styles.destructive(), className] });
  const content = (
    <>
      {icon ? (
        <span className={styles.icon({ class: destructive && styles.destructiveIcon() })}>
          {icon}
        </span>
      ) : null}
      <span className={styles.label()}>{children}</span>
      {shortcut ? <Shortcut keys={shortcutKeys(shortcut)} /> : null}
    </>
  );
  const keyshortcuts = shortcut ? ariaShortcut(shortcut, apple) : undefined;
  if (href) {
    return (
      <Menu.LinkItem
        href={href}
        label={label}
        onClick={onClick}
        aria-keyshortcuts={keyshortcuts}
        data-slot="dropdown-menu-item"
        className={itemClass}
      >
        {content}
      </Menu.LinkItem>
    );
  }
  if (disabled) {
    // Arrows and typing skip a disabled item, as they do under Radix, so it stays out of the
    // menu's focus list and only announces itself as unavailable.
    return (
      <div
        role="menuitem"
        aria-disabled="true"
        tabIndex={-1}
        data-disabled=""
        data-slot="dropdown-menu-item"
        data-variant={variant}
        className={itemClass}
      >
        {content}
      </div>
    );
  }
  return (
    <Menu.Item
      label={label}
      onClick={onClick}
      aria-keyshortcuts={keyshortcuts}
      data-slot="dropdown-menu-item"
      data-variant={variant}
      className={itemClass}
    >
      {content}
    </Menu.Item>
  );
}

/** An item that turns an option on or off. The menu stays open when it is chosen. */
export function DropdownMenuCheckboxItem({
  children,
  checked,
  defaultChecked,
  onCheckedChange,
  shortcut,
  disabled,
  label,
  className,
}: DropdownMenuCheckboxItemProps) {
  const apple = useApplePlatform();
  return (
    <Menu.CheckboxItem
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={(next) => onCheckedChange?.(next)}
      closeOnClick={false}
      disabled={disabled}
      label={label}
      aria-keyshortcuts={shortcut ? ariaShortcut(shortcut, apple) : undefined}
      data-slot="dropdown-menu-checkbox-item"
      className={styles.item({ class: [styles.checkable(), className] })}
    >
      <Menu.CheckboxItemIndicator className={styles.indicator()}>
        <CheckIcon />
      </Menu.CheckboxItemIndicator>
      <span className={styles.label()}>{children}</span>
      {shortcut ? <Shortcut keys={shortcutKeys(shortcut)} /> : null}
    </Menu.CheckboxItem>
  );
}

/** Options where one at a time is chosen. */
export function DropdownMenuRadioGroup({
  value,
  defaultValue,
  onValueChange,
  label,
  children,
}: DropdownMenuRadioGroupProps) {
  const group = (
    <Menu.RadioGroup
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => onValueChange?.(String(next))}
    >
      {children}
    </Menu.RadioGroup>
  );
  if (label == null) return group;
  return (
    <Menu.Group>
      <Menu.GroupLabel className={styles.groupLabel()}>{label}</Menu.GroupLabel>
      {group}
    </Menu.Group>
  );
}

/** One option of a radio group. The menu stays open when it is chosen. */
export function DropdownMenuRadioItem({
  value,
  children,
  shortcut,
  disabled,
  label,
  className,
}: DropdownMenuRadioItemProps) {
  const apple = useApplePlatform();
  return (
    <Menu.RadioItem
      value={value}
      closeOnClick={false}
      disabled={disabled}
      label={label}
      aria-keyshortcuts={shortcut ? ariaShortcut(shortcut, apple) : undefined}
      data-slot="dropdown-menu-radio-item"
      className={styles.item({ class: [styles.checkable(), className] })}
    >
      <Menu.RadioItemIndicator className={styles.indicator()}>
        <DotIcon />
      </Menu.RadioItemIndicator>
      <span className={styles.label()}>{children}</span>
      {shortcut ? <Shortcut keys={shortcutKeys(shortcut)} /> : null}
    </Menu.RadioItem>
  );
}

/** Items under a heading. */
export function DropdownMenuGroup({ label, children, className }: DropdownMenuGroupProps) {
  return (
    <Menu.Group className={className}>
      {label != null ? (
        <Menu.GroupLabel className={styles.groupLabel()}>{label}</Menu.GroupLabel>
      ) : null}
      {children}
    </Menu.Group>
  );
}

/** An item that opens a nested menu. Right opens it and Left closes it. */
export function DropdownMenuSub({
  label,
  icon,
  disabled,
  defaultOpen,
  children,
  className,
}: DropdownMenuSubProps) {
  const container = useContext(MenuContainerContext);
  const direction = useDirection();
  return (
    <Menu.SubmenuRoot defaultOpen={defaultOpen}>
      <Menu.SubmenuTrigger
        disabled={disabled}
        data-slot="dropdown-menu-sub-trigger"
        className={styles.item()}
      >
        {icon ? <span className={styles.icon()}>{icon}</span> : null}
        <span className={styles.label()}>{label}</span>
        <span className={styles.chevron()}>
          <ChevronRightIcon />
        </span>
      </Menu.SubmenuTrigger>
      <Menu.Portal container={container ?? undefined}>
        <Menu.Positioner
          sideOffset={6}
          alignOffset={-5}
          collisionPadding={8}
          className={styles.positioner({ class: styles.subLayer() })}
        >
          <Menu.Popup
            dir={direction}
            data-slot="dropdown-menu-sub-popup"
            ref={highlightGlide}
            className={styles.popup({
              class: [styles.subLayer(), "max-h-(--available-height)", className],
            })}
          >
            {children}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.SubmenuRoot>
  );
}

/** A line between items or groups. */
export function DropdownMenuSeparator({ className }: DropdownMenuSeparatorProps) {
  return <Menu.Separator className={styles.separator({ className })} />;
}

/** The keys of a shortcut, each in its own key cap. Screen readers get aria-keyshortcuts instead. */
function Shortcut({ keys }: { keys: string[] }) {
  return (
    <span aria-hidden="true" data-slot="dropdown-menu-shortcut" className={styles.shortcut()}>
      <Kbd keys={keys} />
    </span>
  );
}

function CheckIcon() {
  return <Icon name="check" />;
}

function DotIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
    </svg>
  );
}

function ChevronRightIcon() {
  return <Icon name="chevron-right" />;
}
