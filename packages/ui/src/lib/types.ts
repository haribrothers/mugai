/** The ten kinds of things, in the order that every list of kinds has. */
export const kindNames = [
  "page",
  "canvas",
  "table",
  "pad",
  "issue",
  "runbook",
  "secret",
  "voice",
  "file",
  "cards",
] as const;
export type KindName = (typeof kindNames)[number];

/** The colours of a drawn icon. Ink is the colour of the text around it. */
export const tints = ["ink", "grey", "green", "marigold", "blue", "teal", "violet", "pink", "red"] as const;
export type Tint = (typeof tints)[number];

export type Role = "owner" | "admin" | "editor" | "viewer" | "guest";

export type StateGroup = "triage" | "backlog" | "unstarted" | "started" | "completed" | "cancelled";
/** A status of an issue. The colour is one of the paints: grey, green, teal, blue, violet, pink, red, marigold. */
export interface IssueState {
  id: string;
  name: string;
  group: StateGroup;
  color: string;
}

export type SecretKind =
  | "login"
  | "card"
  | "bank"
  | "code"
  | "wifi"
  | "membership"
  | "note"
  | "identity"
  | "passport"
  | "driving"
  | "key"
  | "env"
  | "ssh"
  | "database"
  | "licence"
  | "recovery"
  | "custom";

export type CoverKind = "hills" | "fireflies" | "dawn" | "drift" | "gradient" | "color" | "image";
export interface Cover {
  kind: CoverKind;
  /** The palette's id, or the address of the picture. */
  value: string;
  /** The number that places grow from: the same number always gives the same place. */
  seed?: number;
  /** Where a picture is held, 0 at its top and 100 at its foot. */
  y?: number;
}
