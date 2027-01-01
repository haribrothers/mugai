import { useState } from "react";
import { Glyph, PageTab } from "../../src";

export const about = { group: "Navigation", order: 3, height: 180 } as const;

function Example() {
  const [view, setView] = useState("Active"),
    [side, setSide] = useState("Notes");
  return (
    <div className="col">
      <div>
        <p className="cap">Views of the issues in Ordering app, with two that people saved at the end</p>
        <div className="row" role="group" aria-label="Views" style={{ gap: 2 }}>
          {(
            [
              ["All"],
              ["Active"],
              ["Backlog"],
              ["This cycle"],
              ["Payments", "💳"],
              ["Waiting for the kitchen"],
            ] as const
          ).map(([name, icon]) => (
            <PageTab
              key={name}
              on={view === name}
              icon={icon && <Glyph icon={icon} size={14} />}
              onClick={() => setView(name)}
            >
              {name}
            </PageTab>
          ))}
        </div>
      </div>
      <div>
        <p className="cap">The two sides of a meeting's notes</p>
        <div className="row" role="group" aria-label="Meeting" style={{ gap: 2 }}>
          {["Notes", "What was said"].map((name) => (
            <PageTab key={name} on={side === name} onClick={() => setSide(name)}>
              {name}
            </PageTab>
          ))}
        </div>
      </div>
    </div>
  );
}
export default Example;
