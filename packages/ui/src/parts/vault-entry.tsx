import {
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  Plus,
  Star,
  Terminal,
  TriangleAlert,
} from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { dayDiff, useDays } from "#lib/days";
import type { SecretKind } from "#lib/types";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Button } from "#ui/button";
import { DropdownMenu, DropdownMenuGroup, DropdownMenuItem } from "#ui/dropdown-menu";
import { IconButton } from "./icon-button";
import { IconPicker } from "./icon-picker";
import { PasswordStrength } from "./password-generator";
import { SecretMark, secretIcons } from "./secret-mark";
import { OneTimeCode, type OneTimeCodeProps, SecretValue } from "./secret-value";
import { isCovered, type VaultField, VaultFieldItems, type VaultFieldType, VaultForm } from "./vault-form";
import { VaultJoin, type VaultJoinProps } from "./vault-join";

/** What of an entry can be changed. */
export interface VaultDraft {
  title: string;
  kind: SecretKind;
  fields: readonly VaultField[];
  notes?: string;
  /** The day it runs out, as 2026-12-28. */
  expires?: string;
}
export interface VaultEntryData extends VaultDraft {
  id: string;
  /** Its own icon, if somebody gave it one. */
  icon?: string;
  /** Where it is kept: the names, and a mark of 13 in front of them. */
  place?: { name: string; mark: ReactNode };
  starred?: boolean;
  /** The names that commands use for it, without the dollar sign. */
  names?: readonly string[];
  /** When it was changed, in words: "2 days ago", "14 Oct". */
  changed: string;
  /** What it held before. The value comes only when somebody asks for it. */
  earlier?: readonly { id: string; label: string; when: string; value?: string }[];
}
export interface VaultEntryProps {
  entry: VaultEntryData;
  /** What is wrong with it and what to do, in words. */
  why?: string;
  /** It can be read here and not changed. */
  still?: boolean;
  /** While it is changed: what is in the form. The app keeps it, so nothing is lost when the vault locks. */
  draft?: VaultDraft;
  onDraft: (draft: VaultDraft) => void;
  /** Starts a change. */
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  /** Adds an empty field at the end of the draft, and starts one first if there is none. */
  onAddField: (type: VaultFieldType) => void;
  /** It becomes another kind. The kind says which fields are there at first. */
  onKind: (kind: SecretKind) => void;
  /** Somebody asks for a covered value, of a field or an earlier one. Give it its value, or take it away again. */
  onShow: (id: string, show: boolean) => void;
  /** Copies a value, shown or not. */
  onCopy: (id: string) => void;
  /** The code of a one-time code field, as OneTimeCode takes it. */
  readCode: (id: string) => ReturnType<OneTimeCodeProps["read"]>;
  onCopyCode: (code: string) => void;
  /** Makes a password to a recipe. */
  make: Parameters<typeof VaultForm>[0]["make"];
  onIcon: (icon?: string) => void;
  onStar: () => void;
  /** The lines of its menu. */
  menu?: ReactNode;
  /** The places it can move to, as lines of a menu. */
  places?: ReactNode;
  /** It is from a vault that isn't joined yet, so only its name and kind show. */
  join?: VaultJoinProps;
  className?: string;
}

const groups = {
  everyday: ["login", "card", "bank", "code", "wifi", "membership", "note", "custom"],
  papers: ["identity", "passport", "driving"],
  building: ["key", "env", "ssh", "database", "licence", "recovery"],
} as const satisfies Record<string, readonly SecretKind[]>;
const site = (value: string) => (/^https?:\/\//i.test(value) ? value : `https://${value}`);
const quietButton = "flex h-7 min-w-0 items-center rounded-control px-2 hover:bg-hover hover:text-foreground";
const plain =
  "border border-input bg-surface outline-none placeholder:text-placeholder focus:border-ring focus-visible:outline-none";

/** One entry of the vault, to read, copy and change. */
export function VaultEntry(props: VaultEntryProps) {
  const words = useWords().vault;
  const { entry, join, className } = props;
  if (!join) return <Opened {...props} />;
  return (
    <div className={className}>
      <header className="mb-5 flex items-center gap-3.5">
        <SecretMark kind={entry.kind} icon={entry.icon} size={48} />
        <div className="min-w-0">
          <h2 className="truncate text-title font-semibold">{entry.title || words.untitled}</h2>
          <p className="text-meta text-muted-foreground">{words.kinds[entry.kind]}</p>
        </div>
      </header>
      <VaultJoin {...join} />
    </div>
  );
}

function Opened(props: VaultEntryProps) {
  const { entry, why, still, draft, onDraft, onAddField, className } = props;
  const words = useWords().vault;
  const { date } = useDays();
  const whole = useRef<HTMLDivElement>(null);
  const { names = [], earlier = [] } = entry;

  // A new field asks for its name first. The menu gives the focus back before that.
  const adding = useRef(false);
  const count = draft?.fields.length ?? 0;
  useEffect(() => {
    if (!adding.current || !count) return;
    adding.current = false;
    const later = setTimeout(
      () => [...(whole.current?.querySelectorAll<HTMLElement>("[data-label]") ?? [])].at(-1)?.focus(),
      120,
    );
    return () => clearTimeout(later);
  }, [count]);

  const keys = (e: KeyboardEvent) => {
    if (!draft || !(e.metaKey || e.ctrlKey) || (e.key !== "Enter" && e.key !== "s")) return;
    e.preventDefault();
    props.onSave();
  };
  const left = entry.expires ? dayDiff(entry.expires) : 0;
  const notes = draft ? draft.notes : entry.notes;

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a shortcut for the fields inside
    <div ref={whole} className={cn("pb-16", className)} onKeyDown={keys}>
      <Heading {...props} />
      {why && !draft && (
        <p className="mt-4 flex items-start gap-2.5 rounded-card bg-marigold-subtle px-3.5 py-2.5 text-marigold-text">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>{why}</span>
        </p>
      )}
      {draft ? (
        <VaultForm
          fields={draft.fields}
          onChange={(fields) => onDraft({ ...draft, fields })}
          onShow={(id) => props.onShow(id, true)}
          make={props.make}
        />
      ) : entry.fields.length ? (
        <dl className="mt-5 ring-in overflow-hidden rounded-card border border-border bg-surface">
          {entry.fields.map((f) => (
            <div key={f.id} className="border-b border-border px-4 py-2.5 last:border-0">
              <dt className="flex items-center justify-between text-meta text-muted-foreground">
                {f.label || words.fields[f.type][0]}
                {f.type === "hidden" && <PasswordStrength level={f.level ?? 0} />}
              </dt>
              <dd className="mt-0.5 min-h-7">
                <Shown {...props} field={f} />
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-5 ring-in rounded-card border border-border bg-surface px-4 py-3 text-muted-foreground">
          {words.none}
        </p>
      )}
      {!still && (
        <DropdownMenu
          className="min-w-64"
          trigger={
            <button
              type="button"
              className="mt-2 -ml-2 flex h-8 items-center gap-2 rounded-control px-2 font-medium text-accent-text hover:bg-hover"
            >
              <Plus size={15} />
              {words.addField}
            </button>
          }
        >
          <VaultFieldItems
            onPick={(type) => {
              adding.current = true;
              onAddField(type);
            }}
          />
        </DropdownMenu>
      )}

      {(draft || notes) && (
        <section className="mt-5">
          <h3 className="mb-1.5 text-meta font-medium text-muted-foreground">{words.notes}</h3>
          {draft ? (
            <textarea
              rows={3}
              value={notes ?? ""}
              onChange={(e) => onDraft({ ...draft, notes: e.target.value || undefined })}
              aria-label={words.notes}
              placeholder={words.notesHint}
              className={cn("w-full resize-y rounded-control px-3 py-2", plain)}
            />
          ) : (
            <p className="whitespace-pre-wrap">{notes}</p>
          )}
        </section>
      )}
      {draft ? (
        <label className="mt-4 flex h-9 items-center gap-3 text-muted-foreground">
          <CalendarClock size={15} />
          {words.remind}
          <input
            type="date"
            value={draft.expires ?? ""}
            onChange={(e) => onDraft({ ...draft, expires: e.target.value || undefined })}
            aria-label={words.expiry}
            className={cn("ml-auto h-8 rounded-control px-2.5 text-foreground", plain)}
          />
        </label>
      ) : (
        entry.expires && (
          <p className="mt-4 flex items-center gap-2.5 text-muted-foreground">
            <CalendarClock size={15} />
            {words.runsOut(date(entry.expires, { month: "long", year: true }), left)}
          </p>
        )
      )}
      {!draft && names.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-1.5 flex items-center gap-1.5 text-meta font-medium text-muted-foreground">
            <Terminal size={13} />
            {words.commands}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {names.map((name) => (
              <code key={name} className="rounded-badge bg-code px-1.5 py-0.5 font-mono text-mono">
                ${name}
              </code>
            ))}
          </div>
          <p className="mt-1.5 text-meta text-muted-foreground">{words.neverPrinted}</p>
        </section>
      )}
      {!draft && (
        <footer className="mt-6 border-t border-border pt-3 text-meta text-muted-foreground">
          <p>{words.changed(entry.changed)}</p>
          {earlier.length > 0 && <Earlier {...props} />}
        </footer>
      )}
    </div>
  );
}

function Heading({
  entry,
  still,
  draft,
  onDraft,
  onEdit,
  onSave,
  onCancel,
  onKind,
  onIcon,
  onStar,
  menu,
  places,
}: VaultEntryProps) {
  const words = useWords().vault;
  const kind = draft?.kind ?? entry.kind;
  const { place } = entry;
  const mark = <SecretMark kind={kind} icon={entry.icon} size={48} />;
  return (
    <header className="flex items-start gap-3.5">
      {still ? (
        mark
      ) : (
        <IconPicker
          value={entry.icon}
          onPick={onIcon}
          onRemove={entry.icon ? () => onIcon(undefined) : undefined}
        >
          <button
            type="button"
            aria-label={words.changeIcon}
            title={words.changeIcon}
            className="rounded-overlay transition-[scale] duration-fast hover:scale-105 active:scale-95"
          >
            {mark}
          </button>
        </IconPicker>
      )}
      <div className="min-w-0 flex-1">
        {draft ? (
          <input
            value={draft.title}
            onChange={(e) => onDraft({ ...draft, title: e.target.value })}
            aria-label={words.name}
            // biome-ignore lint/a11y/noAutofocus: a new entry asks for its name first
            autoFocus={!entry.title}
            placeholder={words.nameThis(words.kinds[kind])}
            className={cn("-ml-2 h-8 w-full rounded-control px-2 text-heading font-semibold", plain)}
          />
        ) : (
          <h2 className="truncate py-0.5 text-title leading-7 font-semibold tracking-[-0.015em]">
            {entry.title || words.untitled}
          </h2>
        )}
        <div className="mt-0.5 flex flex-wrap items-center gap-x-1 text-meta text-muted-foreground">
          {draft ? (
            <>
              <DropdownMenu
                trigger={
                  <button type="button" className={cn("-ml-2 gap-1", quietButton)}>
                    {words.kinds[kind]}
                    <ChevronDown size={12} />
                  </button>
                }
              >
                {(["everyday", "papers", "building"] as const).map((group) => (
                  <DropdownMenuGroup key={group} label={words.groups[group]}>
                    {groups[group].map((k) => {
                      const Icon = secretIcons[k].icon;
                      return (
                        <DropdownMenuItem key={k} icon={<Icon size={15} />} onClick={() => onKind(k)}>
                          {words.kinds[k]}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuGroup>
                ))}
              </DropdownMenu>
              {places && (
                <DropdownMenu
                  align="end"
                  trigger={
                    <button
                      type="button"
                      aria-label={words.where(place?.name)}
                      className={cn("gap-1.5", quietButton)}
                    >
                      {place?.mark}
                      <span className="truncate">{place?.name ?? words.noPlace}</span>
                      <ChevronDown size={12} className="shrink-0" />
                    </button>
                  }
                >
                  {places}
                </DropdownMenu>
              )}
            </>
          ) : (
            <>
              <span>{words.kinds[kind]}</span>
              {place && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="flex min-w-0 items-center gap-1.5">
                    {place.mark}
                    <span className="truncate">{place.name}</span>
                  </span>
                </>
              )}
            </>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {draft ? (
          <>
            <Button size="sm" variant="ghost" onClick={onCancel}>
              {words.cancel}
            </Button>
            <Button size="sm" startIcon={<Check size={14} />} onClick={onSave}>
              {words.save}
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              variant="secondary"
              className="mr-1"
              disabled={still}
              startIcon={<Pencil size={13} />}
              onClick={onEdit}
            >
              {words.edit}
            </Button>
            <IconButton label={entry.starred ? words.unstar : words.star} onClick={onStar}>
              <Star size={15} className={cn(entry.starred && "fill-(--marigold) text-marigold")} />
            </IconButton>
            {menu && (
              <DropdownMenu
                align="end"
                trigger={
                  <button
                    type="button"
                    aria-label={words.options(entry.title)}
                    className="reach grid size-7 place-items-center rounded-control text-muted-foreground hover:bg-hover hover:text-foreground"
                  >
                    <MoreHorizontal size={16} />
                  </button>
                }
              >
                {menu}
              </DropdownMenu>
            )}
          </>
        )}
      </div>
    </header>
  );
}

function Shown({ field, onShow, onCopy, readCode, onCopyCode }: VaultEntryProps & { field: VaultField }) {
  const words = useWords().vault;
  const { date } = useDays();
  const { id, type, value } = field;
  if (type === "otp" && value !== "") return <OneTimeCode read={() => readCode(id)} onCopy={onCopyCode} />;
  if (type === "check")
    return (
      <span className="flex items-center gap-1.5">
        {value && <Check size={15} className="text-accent-text" />}
        {value ? words.yes : words.no}
      </span>
    );
  if (type === "url" && value)
    return (
      <a
        href={site(value)}
        target="_blank"
        rel="noreferrer"
        className="-ml-1.5 inline-flex max-w-full items-center gap-1.5 rounded-control px-1.5 py-0.5 text-accent-text hover:bg-hover"
      >
        <span className="truncate">{value.replace(/^https?:\/\//, "")}</span>
        <ExternalLink size={13} className="shrink-0" />
      </a>
    );
  return (
    <SecretValue
      label={field.label || words.fields[type][0]}
      value={type === "date" && value ? date(value, { month: "long", year: true }) : value}
      empty={value === ""}
      hidden={isCovered(field)}
      long={type === "long"}
      onShow={(show) => onShow(id, show)}
      onCopy={() => onCopy(id)}
    />
  );
}

function Earlier({ entry, onShow, onCopy }: VaultEntryProps) {
  const words = useWords().vault;
  const [open, setOpen] = useState(false);
  const earlier = entry.earlier ?? [];
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="mt-1 -ml-1 flex h-7 items-center gap-1 rounded-control px-1 hover:bg-hover hover:text-foreground"
      >
        <ChevronRight size={13} className={cn("transition-transform", open && "rotate-90")} />
        {words.earlier(earlier.length)}
      </button>
      {open && (
        <ul className="mg-fade">
          {earlier.map(({ id, label, when, value }) => (
            <li key={id} className="flex items-center gap-3 border-t border-border py-1.5 first:border-0">
              <span className="w-28 shrink-0 truncate">
                {label}, {when}
              </span>
              <span className="min-w-0 flex-1 text-foreground">
                <SecretValue
                  label={words.earlierThis(label, when)}
                  value={value}
                  hidden
                  onShow={(show) => onShow(id, show)}
                  onCopy={() => onCopy(id)}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
