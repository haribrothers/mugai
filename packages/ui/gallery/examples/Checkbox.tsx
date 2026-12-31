import { useState } from "react";
import { Checkbox, Glyph, SecretMark } from "../../src";
import { projects } from "../data";

export const about = { group: "Inputs", order: 3, height: 320 } as const;

export const css = `
.two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: var(--space-8); align-items: start; }
.inner { display: grid; gap: var(--space-2); padding-left: 28px; }
.name { display: inline-flex; align-items: center; gap: var(--space-2); }
.list { margin: 0; padding: 0; list-style: none; border: 1px solid var(--border); border-radius: var(--radius-card); }
.list li { display: flex; align-items: center; gap: var(--space-3); height: 44px; padding: 0 var(--space-3); border-bottom: 1px solid var(--border); }
.list li:last-child { border: 0; }
.list .off { color: var(--muted-foreground); }
.list b { flex: 1; font-weight: 500; }
`;
const ids = ["ordering", "kitchen", "festival"],
  drafts = [
    ["Redis URL", "env"],
    ["Payment key", "key"],
    ["Kitchen Wi-Fi", "wifi"],
  ] as const;
function Example() {
  const [sees, setSees] = useState(["ordering", "kitchen"]),
    [off, setOff] = useState([1]),
    [fits, setFits] = useState(false);
  const flip = (id: string, on: boolean) => setSees(on ? [...sees, id] : sees.filter((x) => x !== id));
  return (
    <div className="two">
      <div className="col">
        <span className="cap">Partly ticked, because one below isn't</span>
        <Checkbox
          checked={sees.length === ids.length ? true : sees.length ? "indeterminate" : false}
          onCheckedChange={(on) => setSees(on ? ids : [])}
          label="Every project"
        />
        <div className="inner">
          {projects.map((p) => (
            <Checkbox
              key={p.id}
              checked={sees.includes(p.id)}
              onCheckedChange={(on) => flip(p.id, on)}
              label={
                <span className="name">
                  <Glyph icon={p.icon} size={16} />
                  {p.name}
                </span>
              }
            />
          ))}
        </div>
        <Checkbox disabled label="The vault" description="Other AI apps never see it" />
      </div>
      <div className="col">
        <span className="cap">In a list, to leave some out</span>
        <ul className="list">
          {drafts.map(([name, kind], i) => (
            <li key={name} className={off.includes(i) ? "off" : ""}>
              <Checkbox
                checked={!off.includes(i)}
                onCheckedChange={(on) => setOff(on ? off.filter((x) => x !== i) : [...off, i])}
                aria-label={`Add ${name}`}
              />
              <SecretMark kind={kind} size={24} />
              <b>{name}</b>
            </li>
          ))}
        </ul>
        <Checkbox
          checked={fits}
          onCheckedChange={setFits}
          label="I have copied the key"
          error={fits ? undefined : "Tick this once the key is somewhere safe"}
        />
      </div>
    </div>
  );
}
export default Example;
