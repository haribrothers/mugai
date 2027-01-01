import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  FileText,
  FolderClosed,
  Globe,
  Link2,
  Lock,
  type LucideIcon,
  Search,
  UserPlus,
  Users,
} from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { isMail } from "#lib/mail";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Avatar } from "#ui/avatar";
import { Button } from "#ui/button";
import { Dialog, DialogContent, DialogTitle, dialogButtons } from "#ui/dialog";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "#ui/dropdown-menu";
import { Input } from "#ui/input";
import { Switch } from "#ui/switch";
import { IconButton } from "./icon-button";
import { Select } from "./select";
import { settingsPanel } from "./settings";

/** What somebody may do with one thing. */
export type ShareLevel = "read" | "comment" | "edit";
const levels: readonly ShareLevel[] = ["read", "comment", "edit"];

/** Who can open it now: only you, some people, the team, or anyone with the link. */
export type Openness = "me" | "some" | "team" | "link";
const marks: Record<Openness, LucideIcon> = { me: Lock, some: Users, team: Users, link: Globe };

export interface ShareButtonProps {
  openTo: Openness;
  onClick: () => void;
  /** Only the icon. */
  compact?: boolean;
}
/** Says, before it is pressed, who can open the thing. */
export function ShareButton({ openTo, onClick, compact }: ShareButtonProps) {
  const words = useWords().share;
  const Icon = marks[openTo];
  const label = words.now(words.openTo[openTo]);
  if (compact)
    return (
      <IconButton label={label} onClick={onClick}>
        <Icon size={15} aria-hidden="true" />
      </IconButton>
    );
  return (
    <Button
      size="sm"
      variant="secondary"
      className="mr-1"
      startIcon={<Icon size={14} />}
      aria-label={label}
      title={words.openTo[openTo]}
      onClick={onClick}
    >
      {words.share}
    </Button>
  );
}

export interface LevelPickerProps {
  value: ShareLevel;
  onChange: (level: ShareLevel) => void;
  /** Adds "Take away" to the menu. */
  onRemove?: () => void;
  /** Whom it is about, for a screen reader. */
  label: string;
  /** The most this person may be given. Default: "edit". */
  max?: ShareLevel;
}
export function LevelPicker({ value, onChange, onRemove, label, max = "edit" }: LevelPickerProps) {
  const words = useWords().share;
  return (
    <DropdownMenu
      align="end"
      className="min-w-44"
      trigger={
        <button
          type="button"
          aria-label={`${label}: ${words.levels[value]}`}
          className="flex h-8 shrink-0 items-center gap-1 rounded-control px-2 text-muted-foreground hover:bg-hover hover:text-foreground pointer-coarse:h-touch-min"
        >
          {words.levels[value]}
          <ChevronDown size={13} aria-hidden="true" />
        </button>
      }
    >
      {levels.slice(0, levels.indexOf(max) + 1).map((level) => (
        <DropdownMenuItem key={level} label={words.levels[level]} onClick={() => onChange(level)}>
          <span className="flex w-full items-center gap-6">
            {words.levels[level]}
            {level === value && <span className="sr-only">, {words.current}</span>}
            {level === value && <Check size={14} className="ml-auto" aria-hidden="true" />}
          </span>
        </DropdownMenuItem>
      ))}
      {onRemove && <DropdownMenuSeparator />}
      {onRemove && (
        <DropdownMenuItem variant="destructive" onClick={onRemove}>
          {words.takeAway}
        </DropdownMenuItem>
      )}
    </DropdownMenu>
  );
}

/** Somebody who can open it. */
export interface SharePerson {
  id: string;
  name: string;
  src?: string;
  can: ShareLevel;
  /** Why: they made or lead it, were picked by name, or are part of the wider choice above. */
  why: "owner" | "picked" | "wider";
  me?: boolean;
  guest?: boolean;
  /** The most they may be given. A viewer gets at most "comment". */
  max?: ShareLevel;
}
/** Somebody in the team who could be added. */
export interface ShareColleague {
  id: string;
  name: string;
  email: string;
  src?: string;
}
/** An address for people without an account. */
export interface ShareLink {
  address: string;
  /** How often it was opened. */
  seen: number;
  can: "read" | "comment";
  ends: "never" | "week" | "month";
  /** The day it stops, as it is read: "7 January". */
  until?: string;
  /** Left out: it asks for none. */
  password?: string;
}
export type ShareWide = "same" | "team" | "only";

export interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A project has no wider place, and no link for anyone. */
  kind: "item" | "project";
  /** The name of what is shared. */
  name: string;
  /** The page or the project it stands in. */
  inside?: { kind: "page" | "project"; name: string };
  /** The workspace's name. */
  workspace: string;
  /** How many people it has, without guests. */
  members: number;
  wide: ShareWide;
  onWide: (wide: ShareWide) => void;
  /** What everybody in the team may do, when it is open to them. */
  teamCan: ShareLevel;
  onTeamCan: (level: ShareLevel) => void;
  /** Everybody who can open it now. */
  people: readonly SharePerson[];
  onLevel: (id: string, level: ShareLevel) => void;
  onRemove: (id: string) => void;
  /** The rest of the team, for the search. */
  colleagues: readonly ShareColleague[];
  onAdd: (id: string) => void;
  /** Invites a new address as a guest. */
  onInvite: (mail: string) => void;
  link?: ShareLink;
  /** Turns the link on or off. */
  onLink?: (on: boolean) => void;
  onLinkChange?: (change: Partial<Pick<ShareLink, "can" | "ends" | "password">>) => void;
  /** A password to begin with, when the link gets one. */
  suggestPassword?: () => string;
  onCopyLink?: () => void;
  /** Shows the page as somebody with the link sees it. */
  onPreview?: () => void;
  /** Copies the address that opens it for the people above. */
  onCopy: () => void;
  /** The server's address when it can't be reached: everything can then be read and not changed. */
  away?: string;
}
/** Who can open one thing, and what they may do with it. Everything takes effect at once. */
export function ShareDialog(props: ShareDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange} size="md">
      <DialogContent className="gap-0 overflow-y-auto text-ui">
        <Body {...props} />
      </DialogContent>
    </Dialog>
  );
}

function Body(props: ShareDialogProps) {
  const { kind, name, inside, workspace, members, wide, onWide, teamCan, onTeamCan, away, link } = props;
  const words = useWords().share;
  const id = useId();
  const off = Boolean(away);
  const picked = props.people.some((p) => p.why === "picked");
  const choice = { group: `${id}-wide`, off, value: wide, onPick: onWide };
  return (
    <>
      <DialogTitle className="truncate pr-8 text-title">{words.title(name)}</DialogTitle>
      {away && (
        <p role="status" className="mt-3 rounded-card bg-marigold-subtle px-3.5 py-2.5 text-marigold-text">
          {words.away(away)}
        </p>
      )}
      <Add off={off} colleagues={props.colleagues} onAdd={props.onAdd} onInvite={props.onInvite} />
      <h3 className="mt-5 mb-2 font-semibold" id={`${id}-who`}>
        {words.who}
      </h3>
      <div role="radiogroup" aria-labelledby={`${id}-who`} className={settingsPanel}>
        {kind === "item" && inside && (
          <Choice
            {...choice}
            id="same"
            icon={inside.kind === "page" ? FileText : FolderClosed}
            title={words.same[inside.kind](inside.name)}
            note={words.sameNote[inside.kind]}
          />
        )}
        <Choice
          {...choice}
          id="team"
          icon={Users}
          title={words.everybody(workspace)}
          note={words.everybodyNote(members)}
          end={
            off ? (
              <span className="px-2 text-muted-foreground">{words.levels[teamCan]}</span>
            ) : (
              <LevelPicker value={teamCan} onChange={onTeamCan} label={words.everybody(workspace)} />
            )
          }
        />
        <Choice
          {...choice}
          id="only"
          icon={Lock}
          title={picked ? words.onlyThese : words.onlyYou}
          note={words.onlyNote[kind]}
        />
      </div>
      <ul className="mt-3" aria-label={words.people}>
        {props.people.map((p) => (
          <li key={p.id} className="mg-fade flex min-h-11 items-center gap-3 px-1 py-1">
            <span aria-hidden="true">
              <Avatar name={p.name} src={p.src} size="sm" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-medium">{p.name}</span>
              {p.me && <span className="ml-1.5 text-muted-foreground">{words.you}</span>}
              {p.guest && <span className="ml-1.5 text-meta text-muted-foreground">{words.guest}</span>}
            </span>
            {p.why === "picked" && !off ? (
              <LevelPicker
                value={p.can}
                max={p.max}
                label={p.name}
                onChange={(level) => props.onLevel(p.id, level)}
                onRemove={() => props.onRemove(p.id)}
              />
            ) : (
              <span className="px-2 text-muted-foreground">
                {p.why === "owner" ? words.made[kind] : words.levels[p.can]}
              </span>
            )}
          </li>
        ))}
      </ul>
      {kind === "item" && props.onLink && <LinkPart {...props} off={off} link={link} />}
      <div className={cn(dialogButtons, "mt-5")}>
        <Button variant="ghost" startIcon={<Copy size={14} />} onClick={props.onCopy}>
          {words.copyTeam}
        </Button>
        <Button onClick={() => props.onOpenChange(false)}>{words.done}</Button>
      </div>
    </>
  );
}

interface ChoiceProps {
  id: ShareWide;
  group: string;
  value: ShareWide;
  onPick: (wide: ShareWide) => void;
  off: boolean;
  icon: LucideIcon;
  title: string;
  note: string;
  /** Shown at the right while it is the picked one. */
  end?: ReactNode;
}
function Choice({ id, group, value, onPick, off, icon: Icon, title, note, end }: ChoiceProps) {
  const on = value === id;
  const own = useId();
  return (
    <div
      className={cn(
        "relative flex items-center border-b border-border transition-colors duration-fast last:border-0 has-[input:focus-visible]:shadow-[inset_0_0_0_2px_var(--ring)]",
        on ? "bg-accent-subtle" : !off && "hover:bg-hover",
      )}
    >
      <label className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 self-stretch px-3.5 py-2 has-disabled:cursor-default">
        <input
          type="radio"
          name={group}
          checked={on}
          disabled={off}
          onChange={() => onPick(id)}
          aria-labelledby={`${own}-title`}
          aria-describedby={`${own}-note`}
          className="sr-only"
        />
        <Icon
          size={17}
          strokeWidth={1.8}
          aria-hidden="true"
          className={cn("shrink-0", on ? "text-accent-text" : "text-muted-foreground")}
        />
        <span className="min-w-0 flex-1">
          <span id={`${own}-title`} className="block font-medium">
            {title}
          </span>
          <span id={`${own}-note`} className="block text-meta text-muted-foreground">
            {note}
          </span>
        </span>
        {on && !end && <Check size={16} className="mg-pop shrink-0 text-accent-text" aria-hidden="true" />}
      </label>
      {on && end && <span className="mr-2 shrink-0">{end}</span>}
    </div>
  );
}

/** Finds a colleague by name, or lets somebody new in by email. */
function Add({
  off,
  colleagues,
  onAdd,
  onInvite,
}: Pick<ShareDialogProps, "colleagues" | "onAdd" | "onInvite"> & { off: boolean }) {
  const words = useWords().share;
  const [typed, setTyped] = useState("");
  const [at, setAt] = useState(0);
  const id = useId();
  const asked = typed.trim().toLowerCase();
  const found = asked
    ? colleagues.filter((c) => c.name.toLowerCase().includes(asked) || c.email.includes(asked))
    : [];
  const invite = isMail(asked) && !colleagues.some((c) => c.email === asked);
  const count = found.length + (invite ? 1 : 0);
  const take = (n: number) => {
    const person = found[n];
    if (person) onAdd(person.id);
    else if (invite) onInvite(asked);
    else return;
    setTyped("");
    setAt(0);
  };
  const row = (n: number) =>
    cn("flex h-11 w-full items-center gap-3 rounded-control px-2.5 text-left", n === at && "bg-hover");
  return (
    <div className="relative mt-4">
      <Input
        value={typed}
        autoFocus={!off}
        disabled={off}
        onChange={(e) => {
          setTyped(e.target.value);
          setAt(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setAt(clamp(at + (e.key === "ArrowDown" ? 1 : -1), 0, Math.max(0, count - 1)));
          }
          if (e.key === "Enter" && asked) {
            e.preventDefault();
            take(at);
          }
          if (e.key === "Escape" && typed) {
            e.preventDefault();
            e.stopPropagation();
            setTyped("");
          }
        }}
        role="combobox"
        aria-expanded={Boolean(asked)}
        aria-controls={asked ? id : undefined}
        aria-activedescendant={count ? `${id}-${at}` : undefined}
        aria-label={words.add}
        placeholder={words.addHint}
        start={<Search size={15} />}
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
      />
      {asked && !off && (
        <div
          data-float=""
          className="mg-fade absolute inset-x-0 top-full z-10 mt-1 rounded-card look-float p-1"
        >
          <div id={id} role="listbox" aria-label={words.people}>
            {found.map((c, n) => (
              <button
                key={c.id}
                id={`${id}-${n}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={n === at}
                onPointerMove={() => setAt(n)}
                onClick={() => take(n)}
                className={row(n)}
              >
                <span aria-hidden="true">
                  <Avatar name={c.name} src={c.src} size="sm" />
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
                <span className="truncate text-meta text-muted-foreground">{c.email}</span>
              </button>
            ))}
            {invite && (
              <button
                id={`${id}-${found.length}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={at === found.length}
                onPointerMove={() => setAt(found.length)}
                onClick={() => take(found.length)}
                className={row(found.length)}
              >
                <UserPlus size={17} className="ml-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{words.invite(asked)}</span>
              </button>
            )}
          </div>
          {!count && (
            <p role="status" className="px-2.5 py-2 text-muted-foreground">
              {words.nobody}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** An address for somebody without an account. It can want a password, and it can end by itself. */
function LinkPart({
  off,
  link,
  onLink,
  onLinkChange,
  suggestPassword,
  onCopyLink,
  onPreview,
}: ShareDialogProps & { off: boolean }) {
  const words = useWords().share.link;
  const note = useId();
  return (
    <section className="mt-4 border-t border-border pt-4">
      <div className="flex items-center gap-4">
        <Globe
          size={17}
          strokeWidth={1.8}
          aria-hidden="true"
          className={cn("shrink-0", link ? "text-marigold-text" : "text-muted-foreground")}
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{words.title}</h3>
          <p id={note} className="text-meta text-muted-foreground">
            {!link ? words.none : link.seen ? words.seen(link.seen) : words.fresh}
          </p>
        </div>
        <Switch
          disabled={off}
          aria-label={words.title}
          aria-describedby={note}
          checked={Boolean(link)}
          onCheckedChange={(on) => onLink?.(on)}
        />
      </div>
      {link && (
        <div className="mg-rise mt-3.5 grid gap-3">
          <div className="flex gap-2">
            <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-control border border-border bg-background-sunken px-3">
              <Link2 size={14} className="shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 truncate font-mono text-meta">{link.address}</span>
            </div>
            <Button
              variant="secondary"
              startIcon={<Copy size={14} />}
              aria-label={words.copyThis}
              onClick={onCopyLink}
            >
              {words.copy}
            </Button>
            {onPreview && (
              <IconButton label={words.preview} onClick={onPreview} className="size-9">
                <ArrowUpRight size={16} aria-hidden="true" />
              </IconButton>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-muted-foreground">
            <span className="flex items-center gap-2">
              <span aria-hidden="true">{words.they}</span>
              <Select
                label={words.what}
                className="w-36"
                disabled={off}
                value={link.can}
                onChange={(value) => onLinkChange?.({ can: value as ShareLink["can"] })}
                options={[
                  ["read", words.can.read],
                  ["comment", words.can.comment],
                ]}
              />
            </span>
            <span className="flex items-center gap-2">
              <span aria-hidden="true">{words.ends}</span>
              <Select
                label={words.when}
                className="w-36"
                disabled={off}
                value={link.ends}
                onChange={(value) => onLinkChange?.({ ends: value as ShareLink["ends"] })}
                options={[
                  ["never", words.never],
                  ["week", words.week],
                  ["month", words.month],
                ]}
              />
            </span>
          </div>
          <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-2">
            <Switch
              disabled={off}
              aria-label={words.ask}
              checked={link.password !== undefined}
              onCheckedChange={(on) =>
                onLinkChange?.({ password: on ? (suggestPassword?.() ?? "") : undefined })
              }
            />
            <span className="min-w-0 flex-1" aria-hidden="true">
              {words.ask}
            </span>
            {link.password !== undefined && (
              <Input
                disabled={off}
                aria-label={words.password}
                value={link.password}
                onChange={(e) => onLinkChange?.({ password: e.target.value })}
                autoComplete="off"
                spellCheck={false}
                className="w-44"
                size="sm"
              />
            )}
          </div>
          {link.until && <p className="text-meta text-muted-foreground">{words.until(link.until)}</p>}
        </div>
      )}
    </section>
  );
}
