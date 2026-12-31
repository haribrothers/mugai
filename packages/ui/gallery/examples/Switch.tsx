import { useState } from "react";
import { SettingsLine, Switch } from "../../src";

export const about = { group: "Inputs", order: 4, height: 280 } as const;

export const css = `
.two { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: var(--space-8); align-items: start; }
.panel { overflow: hidden; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-card); }
.small { display: flex; align-items: center; justify-content: space-between; height: 32px; }
`;
function Example() {
  const [on, setOn] = useState({
    cycles: true,
    join: false,
    upper: true,
    digits: true,
    symbols: false,
    more: true,
  });
  const at = (k: keyof typeof on) => ({
    checked: on[k],
    onCheckedChange: (v: boolean) => setOn({ ...on, [k]: v }),
  });
  return (
    <div className="two">
      <div className="col">
        <span className="cap">On a settings line, which gives it its name</span>
        <div className="panel">
          <SettingsLine name="Use cycles">
            <Switch aria-label="Use cycles" {...at("cycles")} />
          </SettingsLine>
          <SettingsLine
            name="Add new issues to the running cycle"
            note="Unless they start in the backlog or triage"
          >
            <Switch aria-label="Add new issues to the running cycle" {...at("join")} />
          </SettingsLine>
          <SettingsLine name="Members may add a key of their own" note="Only an owner can change this">
            <Switch aria-label="Members may add a key of their own" checked disabled />
          </SettingsLine>
        </div>
      </div>
      <div className="col">
        <span className="cap">Small, in a panel</span>
        <div>
          <div className="small">
            Capital letters
            <Switch size="sm" aria-label="Capital letters" {...at("upper")} />
          </div>
          <div className="small">
            Digits
            <Switch size="sm" aria-label="Digits" {...at("digits")} />
          </div>
          <div className="small">
            Symbols
            <Switch size="sm" aria-label="Symbols" {...at("symbols")} />
          </div>
        </div>
        <span className="cap">With its own label</span>
        <Switch size="sm" label="Create another" {...at("more")} />
      </div>
    </div>
  );
}
export default Example;
