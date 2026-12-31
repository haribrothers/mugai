import { Lock } from "lucide-react";
import { useState } from "react";
import {
  Glyph,
  Input,
  Sample,
  SettingsChoice,
  SettingsLine,
  SettingsPart,
  SettingsTitle,
  Switch,
} from "../../src";
import { projects } from "../data";

export const about = { group: "Inputs", order: 8, height: 580, width: 840 } as const;

export const css = `
.panel { overflow: hidden; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-card); }
.on { display: flex; align-items: center; gap: var(--space-2); height: 32px; font-weight: 500; }
.money { display: flex; align-items: center; gap: var(--space-1\\.5); }
.grey { color: var(--muted-foreground); }
`;
const says: Record<string, string> = {
  any: "Any connected model",
  local: "Only models on this computer, so nothing about it leaves",
  none: "No model reads it or finds it",
};
function Example() {
  const [on, setOn] = useState(true),
    [limit, setLimit] = useState("20");
  const [reach, setReach] = useState<Record<string, string>>({ kitchen: "local" });
  return (
    <div>
      <SettingsTitle name="AI and models" note="How AI works for everyone in Tiffin.">
        <label className="on">
          {on ? "On" : "Off"}
          <Switch aria-label="Use AI in this workspace" checked={on} onCheckedChange={setOn} />
        </label>
      </SettingsTitle>
      <SettingsPart
        name="What AI may read"
        note="Project by project. This holds for the assistant, for agents and for other AI apps."
      >
        <div className="panel">
          {projects.map((p) => (
            <SettingsLine
              key={p.id}
              stack
              icon={<Glyph icon={p.icon} size={18} />}
              name={p.name}
              note={says[reach[p.id] ?? "any"]}
            >
              <SettingsChoice
                className="w-60"
                label={`Who may read ${p.name}`}
                value={reach[p.id] ?? "any"}
                onChange={(v) => setReach({ ...reach, [p.id]: v })}
                options={[
                  ["any", "Any model"],
                  ["local", "Only on this computer"],
                  ["none", "Nobody"],
                ]}
              />
            </SettingsLine>
          ))}
          <SettingsLine icon={<Lock size={16} />} name="The vault" note="No setting changes this.">
            <span className="grey">Never</span>
          </SettingsLine>
        </div>
      </SettingsPart>
      <SettingsPart
        name="Cost"
        note="When the limit is reached, AI stops and says so. It never runs past it."
        end={<Sample>Sample numbers</Sample>}
      >
        <div className="panel">
          <SettingsLine name="Monthly limit" note="$6.40 used">
            <label className="money">
              <span className="grey">$</span>
              <Input
                size="sm"
                type="number"
                min={1}
                aria-label="Monthly limit in dollars"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                style={{ width: 72 }}
              />
            </label>
          </SettingsLine>
        </div>
      </SettingsPart>
    </div>
  );
}
export default Example;
