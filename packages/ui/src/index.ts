import "#lib/motion";

export * from "#lib/canvas";
export type { CanvasThingProps } from "#lib/canvas-context";
export type { Box, ConnectorProps, LineEnds, Side } from "#lib/canvas-line";
export { type PaletteEntry, type PaletteSources, paletteList } from "#lib/commands";
export {
  type FloorPart,
  type FloorPlanData,
  lengthText,
  type OpeningKind,
  type PlanUnit,
  partBox,
  planBox,
} from "#lib/floor";
export type { PieceGroup, PieceId } from "#lib/floor-pieces.generated";
export type { GraphItem, GraphLink, GraphProject } from "#lib/graph";
export { spendEnter, tabKeys, useOpener } from "#lib/keys";
export { camera, move } from "#lib/motion";
export type { PageDoc, PageMark, PageNode, PageTone } from "#lib/page-doc";
export * from "#lib/types";
export { clamp, cn, reducedMotion, tileRadius } from "#lib/utils";
export { type PartWords, PartWordsProvider, useWords } from "#lib/words";
// Kolam's parts, with Mugai's changes.
export { Avatar, AvatarGroup, type AvatarProps } from "#ui/avatar";
export { Button, type ButtonProps } from "#ui/button";
export { Checkbox, type CheckboxProps } from "#ui/checkbox";
export { CommandGroup, CommandItem, CommandPalette as CommandMenu } from "#ui/command-palette";
export { ContextMenu } from "#ui/context-menu";
export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  dialogButtons,
} from "#ui/dialog";
export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
} from "#ui/dropdown-menu";
export { Input, type InputProps } from "#ui/input";
export { isApplePlatform, Kbd, type KbdProps } from "#ui/kbd";
export { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "#ui/popover";
export { ScrollArea } from "#ui/scroll-area";
export { SegmentedControl } from "#ui/segmented-control";
export {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "#ui/sheet";
export { Slider } from "#ui/slider";
export { Switch } from "#ui/switch";
export { Toast, Toaster, toast } from "#ui/toast";
export { Tooltip } from "#ui/tooltip";
// Mugai's own.
export { Logo } from "./logos/logo";
export { LogoTile, type LogoTileProps, ServiceLogo, type ServiceLogoProps } from "./logos/service-logo";
export { SignInMark, type SignInMarkProps, type SignInWay } from "./logos/sign-in-mark";
export * from "./parts/ai-answer";
export * from "./parts/ai-text";
export * from "./parts/ask-box";
export * from "./parts/block-menu";
export * from "./parts/calc-lines";
export * from "./parts/calculation";
export * from "./parts/canvas-bar";
export * from "./parts/canvas-board";
export * from "./parts/canvas-comment";
export * from "./parts/canvas-item";
export * from "./parts/canvas-lists";
export * from "./parts/canvas-shape";
export * from "./parts/canvas-tools";
export * from "./parts/carry";
export * from "./parts/change-card";
export * from "./parts/command-palette";
export * from "./parts/connector";
export * from "./parts/copyable";
export * from "./parts/cover";
export * from "./parts/cover-picker";
export * from "./parts/create-tiles";
export * from "./parts/database-table";
export * from "./parts/field";
export * from "./parts/floor-plan";
export * from "./parts/folder-mark";
export * from "./parts/furniture-panel";
export { Glyph, type GlyphProps, iconId, readIcon, tintColor } from "./parts/glyph";
export * from "./parts/habit-ticks";
export * from "./parts/health-pill";
export * from "./parts/home-card";
export * from "./parts/icon-button";
export * from "./parts/icon-picker";
export * from "./parts/issue-card";
export * from "./parts/issue-details";
export * from "./parts/issue-outside";
export * from "./parts/issue-parts";
export * from "./parts/issue-row";
export * from "./parts/item-card";
export * from "./parts/item-mark";
export * from "./parts/item-picker";
export * from "./parts/item-tabs";
export * from "./parts/item-thumb";
export * from "./parts/kind";
export * from "./parts/knowledge-graph";
export * from "./parts/language-picker";
export * from "./parts/mail-field";
export * from "./parts/message";
export * from "./parts/offline-note";
export * from "./parts/opening-screen";
export * from "./parts/pad-checks";
export * from "./parts/pad-words";
export * from "./parts/page";
export * from "./parts/page-cards";
export * from "./parts/page-comments";
export * from "./parts/page-editor";
export * from "./parts/palettes";
export * from "./parts/password-generator";
export * from "./parts/phone-bar";
export * from "./parts/pill";
export * from "./parts/presence";
export * from "./parts/priority-mark";
export * from "./parts/qr-code";
export * from "./parts/recovery-key";
export * from "./parts/role-picker";
export * from "./parts/scratchpad";
export * from "./parts/secret-mark";
export * from "./parts/secret-value";
export * from "./parts/select";
export * from "./parts/selection-bar";
export * from "./parts/settings";
export * from "./parts/share-dialog";
export * from "./parts/sidebar";
export * from "./parts/sign-in-button";
export * from "./parts/start-screen";
export * from "./parts/state-mark";
export * from "./parts/step-ideas";
export * from "./parts/steps";
export * from "./parts/sticky-note";
export * from "./parts/study-review";
export * from "./parts/sync-status";
export * from "./parts/table-arrange";
export * from "./parts/table-cards";
export * from "./parts/table-cell";
export * from "./parts/table-chart";
export * from "./parts/table-looks";
export * from "./parts/table-parts";
export * from "./parts/terminal";
export * from "./parts/terminal-ask";
export * from "./parts/terminal-tasks";
export * from "./parts/timeline";
export * from "./parts/vault-entry";
export * from "./parts/vault-form";
export * from "./parts/vault-join";
export * from "./parts/voice-player";
export * from "./theme";
