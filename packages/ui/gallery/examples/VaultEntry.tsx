import { Copy, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  FolderMark,
  Glyph,
  isCovered,
  type PasswordRecipe,
  toast,
  type VaultDraft,
  VaultEntry,
  type VaultEntryData,
  type VaultField,
} from "../../src";
import { dayDate, isoDay } from "../../src/lib/days";

export const about = { group: "Vault", order: 1, height: 1580, width: 1120 } as const;
export const css = `
.two { display: grid; grid-template-columns: 500px 500px; gap: 56px; align-items: start; }
`;

const ago = (days: number) =>
  dayDate(isoDay(-days)).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const ordering = { name: "Ordering app", mark: <Glyph icon="🛵" size={13} /> };
const kitchen = { name: "Kitchen display", mark: <Glyph icon="🍲" size={13} /> };

const codeHost: VaultEntryData = {
  id: "codehost",
  title: "Code host",
  kind: "login",
  place: ordering,
  starred: true,
  changed: ago(44),
  fields: [
    { id: "user", label: "Username", type: "text", value: "asha@tiffin.example" },
    { id: "pass", label: "Password", type: "hidden", value: "Sample-lantern-93-violet", level: 4 },
    { id: "site", label: "Website", type: "url", value: "https://code.example.com" },
    { id: "code", label: "One-time code", type: "otp", value: "SAMPLE" },
  ],
};
const redis: VaultEntryData = {
  id: "redis",
  title: "Redis URL",
  kind: "key",
  place: { name: "Ordering app, Credentials", mark: <FolderMark color="grey" size={13} /> },
  changed: ago(78),
  expires: isoDay(12),
  names: ["REDIS_URL"],
  fields: [
    { id: "key", label: "Key", type: "hidden", value: "redis://sample:not-a-real-password@cache.example" },
    { id: "site", label: "Website", type: "url", value: "" },
  ],
};
const doors: VaultEntryData = {
  id: "doors",
  title: "Kitchen shutter, safe and alarm",
  kind: "code",
  icon: "i:door-closed:marigold",
  place: kitchen,
  starred: true,
  changed: ago(60),
  notes: "Turn the alarm off within 30 seconds of opening the shutter.",
  fields: [
    { id: "code", label: "Code", type: "hidden", value: "4820#" },
    { id: "where", label: "Where", type: "text", value: "15 Temple Road, back lane" },
    { id: "safe", label: "Safe", type: "hidden", value: "11-52-07" },
    { id: "alarm", label: "Alarm", type: "hidden", value: "7731" },
  ],
};
const riders: VaultEntryData = {
  id: "new",
  title: "Riders' app",
  kind: "login",
  place: kitchen,
  changed: ago(0),
  fields: [
    { id: "user", label: "Username", type: "text", value: "" },
    { id: "pass", label: "Password", type: "hidden", value: "" },
    { id: "site", label: "Website", type: "url", value: "" },
  ],
};

/** Stands in for the core, which makes passwords and codes in the app. */
const make = ({ length }: PasswordRecipe) => ({
  value: "tK7+mq?Rz4Wd:xH9nB2e".repeat(3).slice(0, length),
  level: 4 as const,
});
const readCode = async () => ({ code: "799380", ends: Date.now() + 17_000 });
const copied = () => toast.success({ title: "Copied" });
/** The app gives a covered value only when somebody asks for it. Here that is a list of what is open. */
const shut = (fields: readonly VaultField[], open: readonly string[]) =>
  fields.map((f) => (isCovered(f) && f.value && !open.includes(f.id) ? { ...f, value: undefined } : f));

function Entry({ start, why, fresh }: { start: VaultEntryData; why?: string; fresh?: boolean }) {
  const [entry, setEntry] = useState(start);
  const [draft, setDraft] = useState<VaultDraft | undefined>(fresh ? start : undefined);
  const [open, setOpen] = useState<readonly string[]>([]);
  const edit = (): VaultDraft => ({ ...entry, fields: shut(entry.fields, []) });
  const held = (id: string) => entry.fields.find((f) => f.id === id)?.value;
  const leave = () => {
    setDraft(undefined);
    setOpen([]);
  };
  return (
    <VaultEntry
      entry={{ ...entry, fields: shut(entry.fields, open) }}
      why={why}
      draft={draft}
      onDraft={setDraft}
      onEdit={() => setDraft(edit())}
      onCancel={leave}
      onSave={() => {
        if (draft)
          setEntry({
            ...entry,
            ...draft,
            fields: draft.fields.map((f) => ({ ...f, value: f.value ?? held(f.id) })),
          });
        leave();
      }}
      onAddField={(type) => {
        const from = draft ?? edit();
        const field: VaultField = { id: `f${Date.now()}`, label: "", type, value: "" };
        setDraft({ ...from, fields: [...from.fields, field] });
      }}
      onKind={(kind) => draft && setDraft({ ...draft, kind })}
      onShow={(id, show) => {
        if (draft)
          setDraft({
            ...draft,
            fields: draft.fields.map((f) => (f.id === id ? { ...f, value: held(id) } : f)),
          });
        else setOpen(show ? [...open, id] : open.filter((x) => x !== id));
      }}
      onCopy={copied}
      readCode={readCode}
      onCopyCode={copied}
      make={make}
      onIcon={(icon) => setEntry({ ...entry, icon })}
      onStar={() => setEntry({ ...entry, starred: !entry.starred })}
      menu={
        <>
          <DropdownMenuItem icon={<Copy size={15} />}>Copy a link to it</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem icon={<Trash2 size={15} />} variant="destructive">
            Move to Trash
          </DropdownMenuItem>
        </>
      }
      places={[ordering, kitchen].map((place) => (
        <DropdownMenuItem key={place.name} icon={place.mark} onClick={() => setEntry({ ...entry, place })}>
          {place.name}
        </DropdownMenuItem>
      ))}
      join={
        start.id === "theirs"
          ? { how: "device", from: "Office Mac", count: 1, onJoin: (typed) => typed === "lantern harbor" }
          : undefined
      }
    />
  );
}
export default () => (
  <div className="two">
    <div>
      <p className="cap">A sign-in: hidden until asked for, with a one-time code</p>
      <Entry start={codeHost} />
    </div>
    <div>
      <p className="cap">A key that runs out soon, and the name commands use for it</p>
      <Entry start={redis} why="Expires in 12 days. Renew it at the source, then put the new one here." />
    </div>
    <div>
      <p className="cap">A code with notes</p>
      <Entry start={doors} />
    </div>
    <div>
      <p className="cap">New: it opens ready to be filled in</p>
      <Entry start={riders} fresh />
    </div>
    <div>
      <p className="cap">From a vault that isn't joined yet: the name and the kind, and nothing else</p>
      <Entry start={{ ...riders, id: "theirs", title: "Supplier portal" }} />
    </div>
  </div>
);
