import { useState } from "react";
import { type SyncDevice, SyncStatus } from "../../src";

export const about = { group: "Working together", order: 5, height: 650, width: 700 } as const;

const all: SyncDevice[] = [
  { id: "phone", name: "Asha's phone", kind: "phone", seen: "6 min ago" },
  { id: "ipad", name: "Asha's iPad", kind: "tablet", seen: "3 h ago", unread: { count: 3 } },
  { id: "office", name: "Office PC", kind: "computer", seen: "12 Dec", old: true },
];
export default function Example() {
  const [state, setState] = useState<"ok" | "busy" | "paused">("ok");
  const [others, setOthers] = useState(all);
  const sync = () => {
    setState("busy");
    setTimeout(() => setState("ok"), 900);
  };
  return (
    <div style={{ width: 620 }}>
      <p className="cap">In Settings: how it stands, the devices, and the key</p>
      <SyncStatus
        state={state}
        here="this Mac"
        place="Google Drive"
        last="Last synced 4 h ago, with asha.kumar@example.com"
        onOpen={() => {}}
        onSync={sync}
        onPause={(paused) => setState(paused ? "paused" : "ok")}
        onFix={() => setState("ok")}
        devices={[{ id: "mac", name: "Asha's Mac", kind: "laptop" }, ...others]}
        onTakeAway={(id) => setOthers(others.filter((d) => d.id !== id))}
        onAddDevice={() => {}}
        syncKey={{ kept: true, safe: "the Keychain" }}
        onKey={() => {}}
      />
    </div>
  );
}
