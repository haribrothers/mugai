import { Check, CircleAlert } from "lucide-react";
import { LabelPill, Pill, Sample } from "../../src";
import { labels } from "../data";

export const about = { group: "Marks", order: 8, height: 230 } as const;

function Example() {
  return (
    <div className="col">
      <div>
        <p className="cap">How something stands</p>
        <div className="row">
          <Pill tone="green">Working</Pill>
          <Pill tone="green">
            <Check size={12} strokeWidth={2.6} />
            Connected
          </Pill>
          <Pill tone="marigold">
            <CircleAlert size={12} />
            Changed
          </Pill>
          <Pill tone="red">
            <CircleAlert size={12} />
            Needs a look
          </Pill>
          <Pill>Paused</Pill>
          <Pill>Off</Pill>
        </div>
      </div>
      <div>
        <p className="cap">Labels on an issue, in the colours of the project</p>
        <div className="row" style={{ gap: 6 }}>
          {labels.map((l) => (
            <LabelPill key={l.name} {...l} />
          ))}
        </div>
      </div>
      <div>
        <p className="cap">Made-up content says so</p>
        <div className="row">
          <Sample />
          <Sample>Sample numbers</Sample>
        </div>
      </div>
    </div>
  );
}
export default Example;
