import { useState } from "react";
import {
  ShareButton,
  type ShareColleague,
  ShareDialog,
  type ShareLevel,
  type ShareLink,
  type SharePerson,
  type ShareWide,
} from "../../src";
import { people as team } from "../people";

export const about = {
  group: "Working together",
  order: 1,
  height: 780,
  width: 900,
  floats: true,
} as const;

const nila: ShareColleague = { ...team.nila, email: "nila@tiffin.example" };
const wider: SharePerson[] = [
  { ...team.asha, can: "edit", why: "owner", me: true },
  { ...team.ravi, can: "edit", why: "wider" },
  { ...team.meera, can: "edit", why: "wider" },
  { ...team.joseph, can: "comment", why: "wider" },
];
export default function Example() {
  const [open, setOpen] = useState(true);
  const [wide, setWide] = useState<ShareWide>("same");
  const [teamCan, setTeamCan] = useState<ShareLevel>("edit");
  const [picked, setPicked] = useState<SharePerson[]>([]);
  const [link, setLink] = useState<ShareLink>();
  const people = wide === "only" ? [...wider.slice(0, 1), ...picked] : [...wider, ...picked];
  return (
    <div className="row">
      <span className="cap" style={{ margin: 0 }}>
        ShareButton says who can open it before it is pressed
      </span>
      <ShareButton openTo={link ? "link" : wide === "only" ? "me" : "team"} onClick={() => setOpen(true)} />
      <ShareButton compact openTo="some" onClick={() => setOpen(true)} />
      <ShareDialog
        open={open}
        onOpenChange={setOpen}
        kind="item"
        name="Payment retries"
        inside={{ kind: "project", name: "Ordering app" }}
        workspace="Tiffin"
        members={4}
        wide={wide}
        onWide={setWide}
        teamCan={teamCan}
        onTeamCan={setTeamCan}
        people={people}
        onLevel={(id, can) => setPicked(picked.map((p) => (p.id === id ? { ...p, can } : p)))}
        onRemove={(id) => setPicked(picked.filter((p) => p.id !== id))}
        colleagues={picked.length ? [] : [nila]}
        onAdd={() => setPicked([{ ...nila, can: "comment", why: "picked" }])}
        onInvite={() => {}}
        link={link}
        onLink={(on) =>
          setLink(
            on
              ? { address: "mugai.tiffin.example/s/7f3k92qd", seen: 0, can: "read", ends: "never" }
              : undefined,
          )
        }
        onLinkChange={(change) =>
          link &&
          setLink({
            ...link,
            ...change,
            ...(change.ends && {
              until: { never: undefined, week: "7 January", month: "30 January" }[change.ends],
            }),
          })
        }
        suggestPassword={() => "paper-boat-41"}
        onCopyLink={() => {}}
        onPreview={() => setOpen(false)}
        onCopy={() => {}}
      />
    </div>
  );
}
