import { useState } from "react";
import { OfflineNote, SignedOutNote, SilentNote } from "../../src";
import { list } from "../data";

export const about = { group: "Working together", order: 6, height: 820, width: 860 } as const;

export const css = `
.two { display: grid; grid-template-columns: 360px 360px; gap: 48px; align-items: start; }
.pop { padding: 16px; }
`;
const team = { server: "mugai.tiffin.example", workspace: "Tiffin", here: "this Mac", waiting: 2 };
const waiting = list("caching", "costs", "doors").map((item, n) => ({
  ...item,
  when: `${n * 4 + 2} min ago`,
}));
export default function Example() {
  const [busy, setBusy] = useState(false);
  const again = () => {
    setBusy(true);
    setTimeout(() => setBusy(false), 900);
  };
  return (
    <div className="two">
      <div>
        <p className="cap">No connection at all</p>
        <div className="pop look-float rounded-card border-0">
          <OfflineNote here="this Mac" models synced />
        </div>
      </div>
      <div>
        <p className="cap">SilentNote: only the team's server is away</p>
        <div className="pop look-float rounded-card border-0">
          <SilentNote {...team} since="16:04" keeper="Asha Kumar" busy={busy} onRetry={again} />
        </div>
      </div>
      <div>
        <p className="cap">SignedOutNote: the server wants a new sign-in</p>
        <div className="pop look-float rounded-card border-0">
          <SignedOutNote {...team} onSignIn={() => {}} />
        </div>
      </div>
      <div>
        <p className="cap">On a phone, with changes that wait</p>
        <div className="pop look-float rounded-card border-0">
          <OfflineNote here="this iPhone" waiting={waiting} synced />
        </div>
      </div>
    </div>
  );
}
