import { Settings2 } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { AskBox, type AskChip, DropdownMenuItem } from "../../src";
import { items, projects } from "../data";

export const about = { group: "Ask AI", order: 3, height: 390, width: 1100 } as const;

export const css = `
.two { display: grid; grid-template-columns: 640px 368px; gap: 24px 44px; align-items: start; }
`;
const models = [
  { id: "auto", name: "Automatic: the model that fits the job" },
  { id: "quick", name: "Small and quick" },
  { id: "careful", name: "Large and careful" },
];
function Ask({
  typed = "",
  read = [],
  ...rest
}: { typed?: string; read?: AskChip[] } & Partial<ComponentProps<typeof AskBox>>) {
  const [value, setValue] = useState(typed);
  const [chips, setChips] = useState(read);
  const [model, setModel] = useState("auto");
  return (
    <AskBox
      {...rest}
      value={value}
      onChange={setValue}
      onAsk={() => setValue("")}
      chips={chips}
      onLeaveOut={(id) => setChips(chips.filter((chip) => chip.id !== id))}
      onAdd={() => {}}
      model="Sample answers"
      models={models}
      modelId={model}
      onModel={setModel}
      menu={<DropdownMenuItem icon={<Settings2 size={14} />}>AI settings</DropdownMenuItem>}
    />
  );
}
const festival = projects[2]!;
const page = (id: "caching" | "retries"): AskChip => ({ id, name: items[id].name, item: items[id] });
export default function Example() {
  return (
    <div className="two">
      <div>
        <p className="cap">On its own page, about one block, with a question typed in</p>
        <Ask
          wide
          autoFocus
          typed="Which fields do we need for a retry?"
          read={[page("retries"), { id: "block", name: "JSON block" }]}
        />
      </div>
      <div>
        <p className="cap">Beside an open page: the page is read too</p>
        <Ask read={[page("caching")]} />
      </div>
      <div>
        <p className="cap">On a project's page</p>
        <Ask wide read={[{ id: festival.id, name: festival.name, icon: festival.icon, fixed: true }]} />
      </div>
      <div>
        <p className="cap">Beside something AI may not read</p>
        <Ask closed />
      </div>
    </div>
  );
}
