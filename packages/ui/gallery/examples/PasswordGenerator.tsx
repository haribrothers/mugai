import { useEffect, useState } from "react";
import {
  Input,
  type MadePassword,
  OneTimeCode,
  PasswordGenerator,
  type PasswordRecipe,
  PasswordStrength,
  SecretValue,
} from "../../src";

export const about = { group: "Vault", order: 2, height: 560, width: 900, floats: true } as const;

export const css = `
.two { display: grid; grid-template-columns: 380px 400px; gap: 60px; align-items: start; }
.make { display: flex; align-items: center; gap: 8px; }
.make > :first-child { flex: 1; }
dl { margin: 0; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface); font-size: 14px; }
dl > div { padding: 10px 16px; border-top: 1px solid var(--border); }
dl > div:first-child { border-top: 0; }
dt { display: flex; justify-content: space-between; color: var(--muted-foreground); font-size: 13px; }
dd { margin: 2px 0 0; min-height: 28px; }
`;
/** Stands in for the core, which makes passwords and codes in the app. */
const samples: Record<PasswordRecipe["mode"], string> = {
  random: "tK7+mq?Rz4Wd:xH9nB2e",
  words: "Amber-Falcon-Kettle-River-42",
  pin: "480316",
};
const make = ({ mode, length }: PasswordRecipe): MadePassword => ({
  value: mode === "words" ? samples.words : samples[mode].repeat(3).slice(0, length),
  level: mode === "pin" ? 1 : 4,
});
const nextCode = async () => ({ code: "428193", ends: Date.now() + 21_000 });
const noCode = async () => null;
function Example() {
  const [value, setValue] = useState("sample123"),
    [seen, setSeen] = useState(false);
  // Opened here, so that the example shows what is inside.
  useEffect(() => {
    document.querySelector<HTMLElement>('.make [aria-label="Make a password"]')?.click();
  }, []);
  return (
    <div className="two">
      <div>
        <p className="cap">The dice open it. Each time it makes a new one</p>
        <div className="make">
          <Input aria-label="Password" value={value} onChange={(e) => setValue(e.target.value)} />
          <PasswordGenerator make={make} onUse={setValue} />
        </div>
      </div>
      <div>
        <p className="cap">The other pieces an entry is made of</p>
        <dl>
          <div>
            <dt>
              Password
              <PasswordStrength level={4} />
            </dt>
            <dd>
              <SecretValue
                label="Password"
                hidden
                value={seen ? "Sample-lantern-93-violet" : undefined}
                onShow={setSeen}
                onCopy={() => undefined}
              />
            </dd>
          </div>
          <div>
            <dt>Username</dt>
            <dd>
              <SecretValue label="Username" value="asha@tiffin.example" onCopy={() => undefined} />
            </dd>
          </div>
          <div>
            <dt>One-time code</dt>
            <dd>
              <OneTimeCode read={nextCode} onCopy={() => undefined} />
            </dd>
          </div>
          <div>
            <dt>Setup key that can't be read</dt>
            <dd>
              <OneTimeCode read={noCode} onCopy={() => undefined} />
            </dd>
          </div>
          <div>
            <dt>Alarm</dt>
            <dd>
              <SecretValue label="Alarm" empty hidden onCopy={() => undefined} />
            </dd>
          </div>
        </dl>
        <p className="cap" style={{ marginTop: 20 }}>
          How strong it is, in four steps
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {([1, 2, 3, 4] as const).map((n) => (
            <PasswordStrength key={n} level={n} />
          ))}
        </div>
      </div>
    </div>
  );
}
export default Example;
