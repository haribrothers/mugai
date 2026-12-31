import {
  BadgePercent,
  Car,
  CreditCard,
  Database,
  DoorOpen,
  FileLock2,
  IdCard,
  KeyRound,
  Landmark,
  LifeBuoy,
  type LucideIcon,
  NotebookPen,
  Plane,
  ScrollText,
  ShieldPlus,
  SquareTerminal,
  UserRound,
  Wifi,
} from "lucide-react";
import type { SecretKind, Tint } from "#lib/types";
import { tileRadius } from "#lib/utils";
import { Glyph, tintColor } from "./glyph";

export const secretIcons: Record<SecretKind, { icon: LucideIcon; color: Tint }> = {
  login: { icon: UserRound, color: "green" },
  card: { icon: CreditCard, color: "blue" },
  bank: { icon: Landmark, color: "teal" },
  code: { icon: DoorOpen, color: "marigold" },
  wifi: { icon: Wifi, color: "blue" },
  membership: { icon: BadgePercent, color: "pink" },
  note: { icon: NotebookPen, color: "grey" },
  identity: { icon: IdCard, color: "violet" },
  passport: { icon: Plane, color: "violet" },
  driving: { icon: Car, color: "violet" },
  key: { icon: KeyRound, color: "marigold" },
  env: { icon: ScrollText, color: "teal" },
  ssh: { icon: SquareTerminal, color: "grey" },
  database: { icon: Database, color: "blue" },
  licence: { icon: FileLock2, color: "pink" },
  recovery: { icon: LifeBuoy, color: "red" },
  custom: { icon: ShieldPlus, color: "grey" },
};

export interface SecretMarkProps {
  /** The type of entry. */
  kind: SecretKind;
  /** The entry's own icon, if somebody gave it one. */
  icon?: string;
  /** The tile, in px. Default: 32. */
  size?: number;
}
/** The tile in front of an entry: its own icon, or the one for its type. */
export function SecretMark({ kind, icon, size = 32 }: SecretMarkProps) {
  const { icon: Icon, color } = secretIcons[kind];
  const ink = tintColor(color);
  return (
    <span
      className="inline-grid shrink-0 place-items-center"
      style={{
        width: size,
        height: size,
        borderRadius: tileRadius(size),
        background: icon ? "var(--muted)" : `color-mix(in oklab, ${ink} 15%, transparent)`,
        color: ink,
      }}
    >
      {icon ? (
        <Glyph icon={icon} size={Math.round(size * 0.58)} />
      ) : (
        <Icon size={Math.round(size * 0.54)} strokeWidth={1.8} aria-hidden="true" />
      )}
    </span>
  );
}
