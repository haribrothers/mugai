import { useState } from "react";
import { Select, SettingsLine } from "../../src";

export const about = { group: "Inputs", order: 2, height: 250 } as const;

export const css = `
.fields { display: grid; grid-template-columns: 1fr 1.3fr; gap: var(--space-8); align-items: start; }
.field { display: grid; gap: var(--space-1\\.5); }
.field > b { font-weight: 500; }
.panel { border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface); overflow: hidden; }
`;
function Example() {
  const [may, setMay] = useState("read"),
    [ends, setEnds] = useState("90"),
    [who, setWho] = useState("asha"),
    [hide, setHide] = useState("3");
  return (
    <div className="fields">
      <div>
        <p className="cap">In a form, as wide as the other fields</p>
        <div className="col" style={{ gap: 16 }}>
          <div className="field">
            <b>What may it do?</b>
            <Select
              className="w-full"
              label="What it may do"
              value={may}
              onChange={setMay}
              options={[
                ["read", "Only read"],
                ["write", "Read and change"],
              ]}
            />
          </div>
          <div className="field">
            <b>When does it stop working?</b>
            <Select
              className="w-full"
              label="When it stops working"
              value={ends}
              onChange={setEnds}
              options={[
                ["30", "After 30 days"],
                ["90", "After 90 days"],
                ["365", "After a year"],
                ["never", "Never"],
              ]}
            />
          </div>
        </div>
      </div>
      <div>
        <p className="cap">In a settings list, all of one width</p>
        <div className="panel">
          <SettingsLine name="Lead" note="Answers for the project">
            <Select
              className="w-44"
              label="Lead"
              value={who}
              onChange={setWho}
              options={[
                ["asha", "Asha Kumar"],
                ["ravi", "Ravi Menon"],
                ["meera", "Meera Iyer"],
              ]}
            />
          </SettingsLine>
          <SettingsLine name="Hide finished issues after">
            <Select
              className="w-44"
              label="Hide finished issues after"
              value={hide}
              onChange={setHide}
              options={[
                ["0", "Never"],
                ["1", "1 month"],
                ["3", "3 months"],
              ]}
            />
          </SettingsLine>
          <fieldset disabled>
            <SettingsLine name="New issues start as" note="Only the lead can change this">
              <Select
                className="w-44"
                label="New issues start as"
                value="todo"
                onChange={() => undefined}
                options={[["todo", "To do"]]}
              />
            </SettingsLine>
          </fieldset>
        </div>
      </div>
    </div>
  );
}
export default Example;
