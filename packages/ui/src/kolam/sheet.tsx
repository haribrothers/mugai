import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import {
  type ComponentProps,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useLayoutEffect,
} from "react";
import { tv } from "#lib/tv";
import { spendEnter, useOpener } from "#lib/keys";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { useOpenState } from "#ui/dialog";
import { Icon } from "#ui/icon";

export const sheetStyles = tv({
  slots: {
    // The scrim fades with the slide.
    backdrop: [
      "inset-0 z-(--z-overlay) bg-scrim",
      "transition-opacity duration-(--duration-slow) ease-standard motion-reduce:duration-(--duration-fast)",
      "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
    ],
    // Slides --sheet-enter-distance (its full size) in from its side; with reduced motion the slide
    // becomes a short fade.
    popup: [
      "z-(--z-modal) flex flex-col text-foreground text-sm outline-none",
      // The overlay tokens; each side adds the border along its open edge.
      "border-[color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] bg-[var(--overlay-bg,var(--popover))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--overlay-filter,none)]",
      "transition-[translate,opacity] duration-(--duration-slow) ease-enter",
      "motion-reduce:transition-opacity motion-reduce:duration-(--duration-fast)",
      "motion-reduce:starting:opacity-0 motion-reduce:data-starting-style:opacity-0 motion-reduce:data-ending-style:opacity-0",
    ],
    close: "absolute top-3 end-3 text-muted-foreground",
    header: "flex shrink-0 flex-col gap-1.5 p-5 pe-14",
    title: "text-heading text-foreground",
    description: "text-muted-foreground text-sm",
    body: "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5",
    footer:
      "flex shrink-0 flex-col-reverse gap-2 border-border border-t p-5 sm:flex-row sm:justify-end",
  },
  variants: {
    side: {
      right: {
        popup:
          "inset-y-0 right-0 h-full w-full border-l-[length:var(--overlay-border-width,var(--border-width-surface,1px))] motion-safe:starting:translate-x-[var(--sheet-enter-distance,100%)] motion-safe:data-starting-style:translate-x-[var(--sheet-enter-distance,100%)] motion-safe:data-ending-style:translate-x-[var(--sheet-enter-distance,100%)]",
      },
      left: {
        popup:
          "inset-y-0 left-0 h-full w-full border-r-[length:var(--overlay-border-width,var(--border-width-surface,1px))] motion-safe:starting:-translate-x-[var(--sheet-enter-distance,100%)] motion-safe:data-starting-style:-translate-x-[var(--sheet-enter-distance,100%)] motion-safe:data-ending-style:-translate-x-[var(--sheet-enter-distance,100%)]",
      },
      top: {
        popup:
          "inset-x-0 top-0 max-h-full w-full border-b-[length:var(--overlay-border-width,var(--border-width-surface,1px))] motion-safe:starting:-translate-y-[var(--sheet-enter-distance,100%)] motion-safe:data-starting-style:-translate-y-[var(--sheet-enter-distance,100%)] motion-safe:data-ending-style:-translate-y-[var(--sheet-enter-distance,100%)]",
      },
      bottom: {
        popup:
          "inset-x-0 bottom-0 max-h-full w-full border-t-[length:var(--overlay-border-width,var(--border-width-surface,1px))] pb-[env(safe-area-inset-bottom)] motion-safe:starting:translate-y-[var(--sheet-enter-distance,100%)] motion-safe:data-starting-style:translate-y-[var(--sheet-enter-distance,100%)] motion-safe:data-ending-style:translate-y-[var(--sheet-enter-distance,100%)]",
      },
    },
    size: { sm: {}, md: {}, lg: {} },
    // Rendered into a container (such as a preview panel), the sheet stays inside it.
    contained: {
      true: { backdrop: "absolute", popup: "absolute" },
      false: { backdrop: "fixed", popup: "fixed" },
    },
  },
  // Sheets are 360, 480 or 640 px wide from the left or right, and that tall from the top or bottom.
  compoundVariants: [
    { side: ["left", "right"], size: "sm", class: { popup: "max-w-90" } },
    { side: ["left", "right"], size: "md", class: { popup: "max-w-120" } },
    { side: ["left", "right"], size: "lg", class: { popup: "max-w-160" } },
    { side: ["top", "bottom"], size: "sm", class: { popup: "h-90" } },
    { side: ["top", "bottom"], size: "md", class: { popup: "h-120" } },
    { side: ["top", "bottom"], size: "lg", class: { popup: "h-160" } },
  ],
  defaultVariants: { side: "right", size: "sm", contained: false },
});

export interface SheetProps {
  open?: boolean;
  /** Opens the sheet at first, when it is not controlled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The edge it slides in from. */
  side?: "right" | "left" | "top" | "bottom";
  /** 360, 480 or 640 px: the width from the left or right, the height from the top or bottom. */
  size?: "sm" | "md" | "lg";
  /** Where the sheet renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  children?: ReactNode;
}

export interface SheetTriggerProps {
  /** The trigger is a button with these looks. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  size?: "sm" | "md" | "lg" | "icon";
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
}

export interface SheetContentProps {
  className?: string;
  children?: ReactNode;
  /** Shows a close button in the top corner. On by default. */
  closeButton?: boolean;
  /** Names the sheet when it has no SheetTitle. */
  "aria-label"?: string;
}

export type SheetSectionProps = ComponentProps<"div">;

export interface SheetTextProps {
  className?: string;
  children?: ReactNode;
}

export interface SheetState {
  side: NonNullable<SheetProps["side"]>;
  size: NonNullable<SheetProps["size"]>;
  container: HTMLElement | null | undefined;
  /** Where the focus goes when it closes. */
  opener: ReturnType<typeof useOpener>;
}

export const SheetContext = createContext<SheetState | null>(null);

export function useSheet(part: string): SheetState {
  const state = useContext(SheetContext);
  if (!state) throw new Error(`${part} must be inside a Sheet.`);
  return state;
}

/** Lets a description tell its panel that it is there, so the panel can point at it. */
export const DescriptionContext = createContext<((present: boolean) => void) | null>(null);

export function useRegisterDescription() {
  const register = useContext(DescriptionContext);
  useLayoutEffect(() => {
    register?.(true);
    return () => register?.(false);
  }, [register]);
}

const styles = sheetStyles();

/**
 * A panel that slides in from a side for details or secondary tasks, keeping the page visible as
 * context. Focus stays inside while it is open; Esc closes it.
 */
export function Sheet({
  open,
  defaultOpen,
  onOpenChange,
  side = "right",
  size = "sm",
  container,
  children,
}: SheetProps) {
  const [isOpen, setOpen] = useOpenState(open, defaultOpen, onOpenChange);
  const opener = useOpener(isOpen);
  return (
    <SheetContext value={{ side, size, container, opener }}>
      <BaseDialog.Root
        open={isOpen}
        onOpenChange={(next) => setOpen(next)}
        modal={!container}
      >
        {children}
      </BaseDialog.Root>
    </SheetContext>
  );
}

/** Opens the sheet. A button by default; `render` swaps in another element. */
export function SheetTrigger({
  variant = "outline",
  size,
  className,
  render,
  children,
  ...props
}: SheetTriggerProps & {
  /** Renders the trigger as another element, such as `render={<Button variant="ghost" />}`. */
  render?: ReactElement;
}) {
  return (
    <BaseDialog.Trigger
      data-slot="sheet-trigger"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BaseDialog.Trigger>
  );
}

/** The panel, over a scrim. */
export function SheetContent({
  className,
  children,
  closeButton = true,
  "aria-label": ariaLabel,
}: SheetContentProps) {
  const { side, size, container, opener } = useSheet("SheetContent");
  const words = useWords();
  const parts = sheetStyles({ side, size, contained: Boolean(container) });
  return (
    <BaseDialog.Portal container={container ?? undefined}>
      <BaseDialog.Backdrop data-slot="sheet-backdrop" className={parts.backdrop()} />
      <BaseDialog.Popup
        data-slot="sheet-content"
        data-side={side}
        data-size={size}
        aria-label={ariaLabel}
        finalFocus={opener}
        onKeyDown={spendEnter}
        className={parts.popup({ className })}
      >
        {children}
        {closeButton ? (
          <BaseDialog.Close
            data-slot="sheet-close-icon"
            render={<Button variant="ghost" size="icon" className={styles.close()} />}
            aria-label={words.close}
          >
            <CloseIcon />
          </BaseDialog.Close>
        ) : null}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}

export function SheetHeader({ className, ...props }: SheetSectionProps) {
  return <div data-slot="sheet-header" className={styles.header({ className })} {...props} />;
}

/** The sheet's accessible name: "Order #1042". */
export function SheetTitle({ className, children }: SheetTextProps) {
  return (
    <BaseDialog.Title data-slot="sheet-title" className={styles.title({ className })}>
      {children}
    </BaseDialog.Title>
  );
}

export function SheetDescription({ className, children }: SheetTextProps) {
  return (
    <BaseDialog.Description
      data-slot="sheet-description"
      className={styles.description({ className })}
    >
      {children}
    </BaseDialog.Description>
  );
}

/** The content; it scrolls between the header and footer. */
export function SheetBody({ className, ...props }: SheetSectionProps) {
  return <div data-slot="sheet-body" className={styles.body({ className })} {...props} />;
}

export function SheetFooter({ className, ...props }: SheetSectionProps) {
  return <div data-slot="sheet-footer" className={styles.footer({ className })} {...props} />;
}

/** Closes the sheet. A button by default; `render` swaps in another element. */
export function SheetClose({
  variant = "outline",
  size,
  className,
  render,
  children,
  ...props
}: SheetTriggerProps & {
  /** Renders the close control as another element. */
  render?: ReactElement;
}) {
  return (
    <BaseDialog.Close
      data-slot="sheet-close"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BaseDialog.Close>
  );
}

function CloseIcon() {
  return <Icon name="x" />;
}
