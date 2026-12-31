import {
  Camera,
  Check,
  ChevronRight,
  CloudUpload,
  FolderSync,
  GitMerge,
  Globe,
  KeyRound,
  Laptop,
  LogIn,
  type LucideIcon,
  Monitor,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Smartphone,
  Tablet,
  TriangleAlert,
  WifiOff,
} from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { Dialog, DialogContent, DialogTitle, dialogButtons } from "#ui/dialog";
import { Input } from "#ui/input";
import { ItemMark, type MarkedItem } from "./item-mark";
import type { WaitingItem } from "./offline-note";
import { Pill } from "./pill";
import { SettingsLine, SettingsPart, settingsPanel } from "./settings";

/** Why it can't go on without the person: the place is full, gone, wants a sign-in, misses something, or the key doesn't fit. */
export type SyncStuck = "full" | "gone" | "signin" | "missing" | "key";
export type SyncState = "ok" | "busy" | "offline" | "paused" | SyncStuck;

export interface SyncDevice {
  id: string;
  name: string;
  kind: "laptop" | "computer" | "phone" | "tablet" | "browser";
  /** When it was last in step: "2 hours ago". Left out for this device. */
  seen?: string;
  /** It hasn't been seen for two weeks. */
  old?: boolean;
  /** Files from it that can't be read. `long` when that has been so for more than a day. */
  unread?: { count: number; long?: boolean };
}
export interface SyncClash {
  id: string;
  item: MarkedItem;
  name: string;
  /** The page where both versions stand side by side. */
  href: string;
  /** The other device. */
  device?: string;
  when: string;
}
export interface SyncStatusProps {
  state: SyncState;
  /** What this device is called: "this Mac". */
  here: string;
  /** Where the workspace is kept: "Google Drive". */
  place: string;
  /** When it last synced, and through what: "Last synced 2 minutes ago, with asha@tiffin.example". */
  last: string;
  /** What can't leave yet, the last change first. */
  waiting?: readonly WaitingItem[];
  onOpen: (id: string) => void;
  onSync: () => void;
  onPause: (paused: boolean) => void;
  /** The button of a state that is stuck: sign in, find the folder, try again, put it back, enter the key. */
  onFix: () => void;
  /** Leads to the choice of another place. */
  onElsewhere?: () => void;
  /** What was changed in two places. */
  clashes?: readonly SyncClash[];
  /** This device first. */
  devices: readonly [SyncDevice, ...SyncDevice[]];
  onTakeAway: (id: string) => void;
  onAddDevice?: () => void;
  /** The address of one's own server. It keeps the devices apart by sign-in, so there is no key and none is added here. */
  server?: string;
  /** Whether the key was kept, or comes by itself with iCloud. */
  syncKey?: {
    kept?: boolean;
    cloud?: boolean /** Where this device keeps it: "the Keychain". */;
    safe: string;
  };
  /** Shows the key, or saves it for the first time. Ask for the device's own lock first. */
  onKey?: () => void;
}

const tones = {
  green: "bg-accent-subtle text-accent-text",
  marigold: "bg-marigold-subtle text-marigold-text",
  red: "bg-danger-subtle text-danger-text",
} as const;
const looks: Record<SyncState, [LucideIcon, keyof typeof tones]> = {
  ok: [Check, "green"],
  busy: [RefreshCw, "green"],
  offline: [WifiOff, "marigold"],
  paused: [Pause, "marigold"],
  full: [TriangleAlert, "red"],
  gone: [TriangleAlert, "red"],
  signin: [TriangleAlert, "red"],
  missing: [TriangleAlert, "red"],
  key: [TriangleAlert, "red"],
};
const fixes: Record<SyncStuck, LucideIcon> = {
  signin: LogIn,
  gone: FolderSync,
  full: RefreshCw,
  missing: CloudUpload,
  key: KeyRound,
};
const isStuck = (state: SyncState): state is SyncStuck => state in fixes;
const machines: Record<SyncDevice["kind"], LucideIcon> = {
  laptop: Laptop,
  computer: Monitor,
  phone: Smartphone,
  tablet: Tablet,
  browser: Globe,
};

/** How the syncing stands, which devices take part, and what to do when it doesn't work. */
export function SyncStatus(props: SyncStatusProps) {
  const { state, clashes = [], devices, server, syncKey, onKey, onAddDevice, onTakeAway } = props;
  const words = useWords().sync;
  const old = devices.filter((d) => d.old).map((d) => d.name);
  return (
    <>
      <Standing {...props} />
      {clashes.length > 0 && (
        <SettingsPart name={words.clashes.title} note={words.clashes.note}>
          <ul className={settingsPanel}>
            {clashes.map((c) => (
              <li key={c.id} className="border-b border-border last:border-b-0">
                <a
                  href={c.href}
                  className="group/c flex min-h-14 items-center gap-3.5 px-4 py-2 hover:bg-hover"
                >
                  <ItemMark item={c.item} size={20} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{c.name}</span>
                    <span className="block truncate text-meta text-muted-foreground">
                      {words.clashes.where(c.device, c.when)}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 font-medium text-accent-text max-md:sr-only">
                    <GitMerge size={15} aria-hidden="true" />
                    {words.clashes.compare}
                  </span>
                  <ChevronRight
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-muted-foreground transition-transform duration-fast group-hover/c:translate-x-0.5"
                  />
                </a>
              </li>
            ))}
          </ul>
        </SettingsPart>
      )}
      <SettingsPart
        name={words.devices.title}
        note={server ? words.devices.server(server) : old.length ? words.devices.old(old) : undefined}
        end={
          !server &&
          onAddDevice && (
            <Button size="sm" variant="secondary" startIcon={<Plus size={14} />} onClick={onAddDevice}>
              {words.devices.add}
            </Button>
          )
        }
      >
        <ul className={settingsPanel}>
          {devices.map((d, n) => {
            const Icon = machines[d.kind];
            return (
              <li
                key={d.id}
                className="flex min-h-14 items-center gap-3.5 border-b border-border px-4 py-2 last:border-b-0"
              >
                <Icon
                  size={20}
                  strokeWidth={1.7}
                  className="shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{d.name}</p>
                  <p className="text-meta text-muted-foreground">
                    {n ? words.devices.seen(d.seen ?? "") : words.devices.now}
                  </p>
                  {d.unread && (
                    <p className="text-meta text-pretty text-marigold-text">
                      {words.devices.unread(d.unread.count, d.name, Boolean(d.unread.long))}
                    </p>
                  )}
                </div>
                {n ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={words.devices.takeThis(d.name)}
                    onClick={() => onTakeAway(d.id)}
                  >
                    {words.devices.takeAway}
                  </Button>
                ) : (
                  <Pill tone="green">{words.devices.thisOne}</Pill>
                )}
              </li>
            );
          })}
        </ul>
      </SettingsPart>
      {!server && syncKey && (
        <SettingsPart name={words.key.title} note={words.key.note}>
          <div className={settingsPanel}>
            <SettingsLine
              icon={<KeyRound size={16} aria-hidden="true" />}
              name={syncKey.cloud ? words.key.cloud : syncKey.kept ? words.key.kept : words.key.lost}
              note={
                syncKey.cloud
                  ? words.key.cloudNote
                  : syncKey.kept
                    ? words.key.keptNote(props.here, syncKey.safe)
                    : words.key.lostNote
              }
            >
              <Button
                size="sm"
                variant={syncKey.kept || syncKey.cloud ? "ghost" : "secondary"}
                disabled={state === "key"}
                onClick={onKey}
              >
                {syncKey.kept || syncKey.cloud ? words.key.show : words.key.save}
              </Button>
            </SettingsLine>
          </div>
        </SettingsPart>
      )}
    </>
  );
}

/** The state in one sentence, the two things to do, and what waits. */
function Standing({
  state,
  here,
  place,
  last,
  waiting = [],
  onOpen,
  onSync,
  onPause,
  onFix,
  onElsewhere,
}: SyncStatusProps) {
  const words = useWords().sync;
  const [all, setAll] = useState(false);
  const [Icon, tone] = looks[state];
  const count = waiting.length;
  const stuck = isStuck(state) ? state : undefined;
  const Fix = stuck && fixes[stuck];
  const { title, note } = words.states[state]({ place, here, last, waiting: count });
  const held = count > 0 && state !== "ok" && state !== "busy";
  return (
    <section aria-label={words.title} className="rounded-card border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-5 max-md:p-4">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", tones[tone])}>
          <Icon
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className={cn(state === "busy" && "motion-safe:animate-[mg-spin_1.1s_linear_infinite]")}
          />
        </span>
        <div className="min-w-0 flex-1 basis-60" role="status">
          <p className="text-heading font-semibold">{title}</p>
          <p className="text-pretty text-muted-foreground">{note}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {stuck && Fix ? (
            <>
              <Button size="sm" onClick={onFix} startIcon={<Fix size={14} />}>
                {words.fix[stuck]}
              </Button>
              {onElsewhere && (stuck === "full" || stuck === "gone") && (
                <Button size="sm" variant="secondary" onClick={onElsewhere}>
                  {words.elsewhere}
                </Button>
              )}
            </>
          ) : (
            <>
              <Button
                size="sm"
                variant="secondary"
                disabled={state !== "ok"}
                onClick={onSync}
                startIcon={<RefreshCw size={14} />}
              >
                {words.now}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onPause(state !== "paused")}
                startIcon={state === "paused" ? <Play size={14} /> : <Pause size={14} />}
              >
                {state === "paused" ? words.carryOn : words.pause}
              </Button>
            </>
          )}
        </div>
      </div>
      {held && (
        <div className="border-t border-border">
          <h3 className="px-5 pt-3 pb-1 text-meta font-medium text-muted-foreground max-md:px-4">
            {words.waitingHere(here)}
          </h3>
          <ul className="pb-2">
            {(all ? waiting : waiting.slice(0, 4)).map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onOpen(item.id)}
                  className="flex min-h-9 w-full items-center gap-3 px-5 text-left hover:bg-hover pointer-coarse:min-h-touch-min max-md:px-4"
                >
                  <ItemMark item={item} size={17} />
                  <span className="min-w-0 flex-1 truncate">
                    {item.type === "secret" ? words.secret : item.name}
                  </span>
                  <span className="text-meta text-muted-foreground">{item.when}</span>
                </button>
              </li>
            ))}
          </ul>
          {count > 4 && (
            <button
              type="button"
              aria-expanded={all}
              onClick={() => setAll(!all)}
              className="reach mb-3 ml-5 rounded-control text-meta font-medium text-accent-text hover:underline max-md:ml-4"
            >
              {all ? words.less : words.more(count - 4)}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

const keyLength = 26;
const plain = (typed: string) =>
  typed
    .toUpperCase()
    .replaceAll("O", "0")
    .replace(/[IL]/g, "1")
    .replace(/[^0-9A-HJKMNP-TV-Z]/g, "");
/** What was typed as the key is written: groups of four with dashes, and no letter that reads like a digit. */
const grouped = (typed: string) =>
  plain(typed)
    .slice(0, keyLength)
    .replace(/(.{4})(?=.)/g, "$1-");

export interface EnterSyncKeyProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Gets the key as it is written. Answers whether it fits. */
  onUse: (key: string) => boolean;
  /** Opens the camera, on a device that has one. */
  onScan?: () => void;
}
/** Asks for the sync key, when the one on this device doesn't open the place. */
export function EnterSyncKey({ open, onOpenChange, onUse, onScan }: EnterSyncKeyProps) {
  const words = useWords().sync.enter;
  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="sm">
      <DialogContent className="text-ui">
        <DialogTitle>{words.title}</DialogTitle>
        <p className="-mt-2 text-pretty text-muted-foreground">{words.where}</p>
        <KeyForm
          onScan={onScan}
          onUse={(key) => {
            const fits = onUse(key);
            if (fits) onOpenChange(false);
            return fits;
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
function KeyForm({ onUse, onScan }: Pick<EnterSyncKeyProps, "onUse" | "onScan">) {
  const words = useWords().sync.enter;
  const id = useId();
  const [typed, setTyped] = useState("");
  const [bad, setBad] = useState(false);
  const use = (e: FormEvent) => {
    e.preventDefault();
    setBad(!onUse(typed));
  };
  return (
    <form onSubmit={use}>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {words.label}
      </label>
      <Input
        id={id}
        autoFocus
        value={typed}
        invalid={bad}
        onChange={(e) => {
          setTyped(grouped(e.target.value));
          setBad(false);
        }}
        className="font-mono"
        spellCheck={false}
        autoComplete="off"
        aria-describedby={`${id}-note`}
      />
      <p
        id={`${id}-note`}
        role={bad ? "alert" : undefined}
        className={cn("mt-1.5 text-meta", bad ? "text-danger-text" : "text-muted-foreground")}
      >
        {bad ? words.bad : words.length(keyLength)}
      </p>
      <div className={cn(dialogButtons, "mt-5")}>
        {onScan && (
          <Button type="button" variant="secondary" startIcon={<Camera size={15} />} onClick={onScan}>
            {words.scan}
          </Button>
        )}
        <Button type="submit" disabled={plain(typed).length < keyLength}>
          {words.use}
        </Button>
      </div>
    </form>
  );
}
