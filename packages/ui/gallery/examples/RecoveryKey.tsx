import { RecoveryKey, toast } from "../../src";

export const about = { group: "Vault", order: 5, height: 380, width: 1000 } as const;
export const css = `
.two-keys { display: grid; grid-template-columns: 420px 420px; gap: 64px; align-items: start; font-size: 14px; }
`;
const copied = () => toast.success({ title: "Copied" });
const saved = () => toast.success({ title: "Saved as a file" });
export default () => (
  <div className="two-keys">
    <div>
      <p className="cap">For the vault, while it is set up</p>
      <RecoveryKey
        value="K7TM-4QXA-9RWD-H2VN-6BPE-Y3CJ"
        action="Open the vault"
        onDone={() => toast.success({ title: "The vault is ready" })}
        onLater={() => toast({ title: "You find it in Settings, under Vault" })}
        onCopy={copied}
        onSave={saved}
      />
    </div>
    <div>
      <p className="cap">For a synced copy</p>
      <RecoveryKey
        opens="sync"
        value="D4HZ-8MKC-2VTR-Q9PA-7WNX-E5GB-3T"
        action="I saved it"
        onDone={() => toast.success({ title: "Saved" })}
        onCopy={copied}
        onSave={saved}
      />
    </div>
  </div>
);
