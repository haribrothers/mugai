import type { IssueState, KindName, SecretKind } from "#lib/types";
import { Glyph } from "./glyph";
import { kindIcons } from "./kind";
import { secretIcons } from "./secret-mark";
import { StateMark } from "./state-mark";

/** What the mark before an item's name is drawn from. */
export interface MarkedItem {
  type: KindName;
  /** Its own icon, if somebody gave it one. */
  icon?: string;
  /** For an issue: its status, and how far along that is. */
  state?: IssueState;
  part?: number;
  /** For a secret: the type of entry. */
  secret?: SecretKind;
}
export interface ItemMarkProps {
  item: MarkedItem;
  /** In px. An issue's mark stops at 16. Default: 20. */
  size?: number;
}
/** An item's own icon if it has one, otherwise its kind. An issue shows its status. */
export function ItemMark({ item, size = 20 }: ItemMarkProps) {
  if (item.type === "issue" && item.state)
    return <StateMark state={item.state} part={item.part} size={Math.min(size, 16)} />;
  if (item.icon) return <Glyph icon={item.icon} size={size} />;
  const Icon = item.secret ? secretIcons[item.secret].icon : kindIcons[item.type];
  return (
    <span
      className="inline-grid shrink-0 place-items-center"
      style={{ width: size, height: size, color: `var(--obj-${item.type}-ink)` }}
    >
      <Icon size={Math.round(size * 0.88)} strokeWidth={1.8} aria-hidden="true" />
    </span>
  );
}
