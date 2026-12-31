import { Kanban, List, Monitor, Moon, Sun } from "lucide-react";
import { type ReactNode, useState } from "react";
import { SegmentedControl } from "../../src";

export const about = { group: "Actions", order: 3, height: 300, width: 620 } as const;

export const css = `
.word { display: flex; align-items: center; gap: var(--space-1\\.5); }
.narrow { width: 292px; padding: var(--space-3); border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface); }
`;
const word = (icon: ReactNode, name: string) => (
  <span className="word">
    {icon}
    {name}
  </span>
);
function Example() {
  const [look, setLook] = useState("light"),
    [kind, setKind] = useState("words");
  return (
    <div className="col">
      <div>
        <p className="cap">Normal, with an icon before each word</p>
        <SegmentedControl
          aria-label="Light or dark"
          value={look}
          onValueChange={setLook}
          options={[
            { value: "light", label: word(<Sun />, "Light") },
            { value: "dark", label: word(<Moon />, "Dark") },
            { value: "system", label: word(<Monitor />, "Match system") },
          ]}
        />
      </div>
      <div className="row" style={{ gap: 40, alignItems: "start" }}>
        <div>
          <p className="cap">Small, in a toolbar</p>
          <SegmentedControl
            size="sm"
            aria-label="Layout"
            defaultValue="board"
            options={[
              { value: "list", label: word(<List />, "List") },
              { value: "board", label: word(<Kanban />, "Board") },
            ]}
          />
        </div>
        <div>
          <p className="cap">One that can't be picked yet</p>
          <SegmentedControl
            size="sm"
            aria-label="How to add them"
            defaultValue="type"
            options={[
              { value: "type", label: "Type them in" },
              { value: "paste", label: "Paste a file", disabled: true },
            ]}
          />
        </div>
      </div>
      <div>
        <p className="cap">As wide as the panel it is in</p>
        <div className="narrow">
          <SegmentedControl
            size="sm"
            fullWidth
            aria-label="Kind of password"
            value={kind}
            onValueChange={setKind}
            options={[
              { value: "random", label: "Random" },
              { value: "words", label: "Words" },
              { value: "pin", label: "PIN" },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
export default Example;
